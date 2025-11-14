import sharp from "sharp";
import * as ort from "onnxruntime-node"; // Already required for Tensor

const YOLO_INPUT_SIZE = 640;
// At the top of utils/yoloHelpers.js

const CLASSES = [
    "person",
    "bicycle",
    "car",
    "motorcycle",
    "airplane",
    "bus",
    "train",
    "truck",
    "boat",
    "traffic light",
    "fire hydrant",
    "stop sign",
    "parking meter",
    "bench",
    "bird",
    "cat",
    "dog",
    "horse",
    "sheep",
    "cow",
    "elephant",
    "bear",
    "zebra",
    "giraffe",
    "backpack",
    "umbrella",
    "handbag",
    "tie",
    "suitcase",
    "frisbee",
    "skis",
    "snowboard",
    "sports ball",
    "kite",
    "baseball bat",
    "baseball glove",
    "skateboard",
    "surfboard",
    "tennis racket",
    "bottle",
    "wine glass",
    "cup",
    "fork",
    "knife",
    "spoon",
    "bowl",
    "banana",
    "apple",
    "sandwich",
    "orange",
    "broccoli",
    "carrot",
    "hot dog",
    "pizza",
    "donut",
    "cake",
    "chair",
    "couch",
    "potted plant",
    "bed",
    "dining table",
    "toilet",
    "tv",
    "laptop",
    "mouse",
    "remote",
    "keyboard",
    "cell phone",
    "microwave",
    "oven",
    "toaster",
    "sink",
    "refrigerator",
    "book",
    "clock",
    "vase",
    "scissors",
    "teddy bear",
    "hair drier",
    "toothbrush",
];

// ... rest of your code ...

/**
 * Converts the raw image buffer into a Float32Array Tensor suitable for YOLOv8.
 * @param {Buffer} imageBuffer - The binary image data (from decoding Base64).
 * @returns {ort.Tensor} The pre-processed input tensor.
 */
export async function preprocessImage(imageBuffer) {
    // 1. Decode, Resize, and Convert to Raw RGB Pixels
    const { data, info } = await sharp(imageBuffer)
        .resize(YOLO_INPUT_SIZE, YOLO_INPUT_SIZE, {
            fit: "fill", // Use 'fill' to stretch to 640x640 (standard YOLOv8 behavior)
        })
        .raw()
        .toBuffer({ resolveWithObject: true });

    // 2. Prepare the Data Array (Normalization and Transposition)
    const inputData = new Float32Array(YOLO_INPUT_SIZE * YOLO_INPUT_SIZE * 3);
    let i = 0; // Pointer for the raw data (RGBRGB...)
    let j = 0; // Pointer for the inputData (RRR...GGG...BBB...)

    for (let y = 0; y < YOLO_INPUT_SIZE; y++) {
        for (let x = 0; x < YOLO_INPUT_SIZE; x++) {
            const r = data[i++] / 255.0; // Normalize R
            const g = data[i++] / 255.0; // Normalize G
            const b = data[i++] / 255.0; // Normalize B

            // Transpose (HWC -> CHW): Place R, G, and B into their correct, separated channel slots
            inputData[j] = r; // R channel section
            inputData[j + 640 * 640] = g; // G channel section
            inputData[j + 2 * 640 * 640] = b; // B channel section

            j++;
        }
    }

    // 3. Create the final ONNX Tensor [1, 3, 640, 640]
    return new ort.Tensor("float32", inputData, [
        1,
        3,
        YOLO_INPUT_SIZE,
        YOLO_INPUT_SIZE,
    ]);
}

// Helper to calculate Intersection over Union (IoU)
function calculateIoU(box1, box2) {
    const x_min = Math.max(box1[0], box2[0]);
    const y_min = Math.max(box1[1], box2[1]);
    const x_max = Math.min(box1[2], box2[2]);
    const y_max = Math.min(box1[3], box2[3]);

    const intersection_area =
        Math.max(0, x_max - x_min) * Math.max(0, y_max - y_min);

    const box1_area = (box1[2] - box1[0]) * (box1[3] - box1[1]);
    const box2_area = (box2[2] - box2[0]) * (box2[3] - box2[1]);

    const union_area = box1_area + box2_area - intersection_area;
    return intersection_area / union_area;
}

// Non-Maximum Suppression (NMS) Algorithm
function nonMaxSuppression(boxes, scores, iou_threshold) {
    // 1. Combine and sort by score descending
    const candidates = boxes.map((box, index) => ({
        box,
        score: scores[index],
        index,
    }));
    candidates.sort((a, b) => b.score - a.score);

    const picked = [];
    while (candidates.length > 0) {
        const best = candidates[0];
        picked.push(best.index);

        candidates.splice(0, 1); // Remove the best box

        // 2. Filter out boxes that highly overlap with the 'best' box
        for (let i = 0; i < candidates.length; i++) {
            const iou = calculateIoU(best.box, candidates[i].box);
            if (iou > iou_threshold) {
                candidates.splice(i, 1); // Remove it
                i--;
            }
        }
    }
    return picked; // Returns indices of the boxes to keep
}

const CONFIDENCE_THRESHOLD = 0.25; // Default YOLO threshold
const IOU_THRESHOLD = 0.45; // Default NMS threshold

/**
 * Processes the raw ONNX output tensor to extract final bounding boxes using NMS.
 * @param {Object} rawResults - The object containing the model output tensor.
 * @returns {Array} An array of final detection objects.
 */
export function postprocessResults(rawResults) {
    // 1. Extract the output tensor (assuming the name is 'output0')
    const outputTensor = rawResults.output0.data; // Name may differ, check model info
    const num_rows = outputTensor.length / 84; // Assuming 84 dimensions (4 box + 80 classes)

    const boxes = [];
    const scores = [];
    const class_ids = [];

    // 2. Loop through all prediction rows
    for (let i = 0; i < num_rows; i++) {
        // Find the index of the start of the prediction row
        const row_start_index = i * 84;

        // Extract box coordinates (x_center, y_center, width, height)
        const x_center = outputTensor[row_start_index + 0];
        const y_center = outputTensor[row_start_index + 1];
        const width = outputTensor[row_start_index + 2];
        const height = outputTensor[row_start_index + 3];

        // Find the best class score and ID
        let max_score = 0;
        let class_id = -1;
        for (let j = 4; j < 84; j++) {
            // Loop over class probabilities (indices 4 through 83)
            const score = outputTensor[row_start_index + j];
            if (score > max_score) {
                max_score = score;
                class_id = j - 4; // Class ID is index relative to the start of the scores
            }
        }

        // 3. Apply confidence filtering
        if (max_score > CONFIDENCE_THRESHOLD) {
            // Convert to [x_min, y_min, x_max, y_max] format
            const x_min = x_center - width / 2;
            const y_min = y_center - height / 2;
            const x_max = x_center + width / 2;
            const y_max = y_center + height / 2;

            boxes.push([x_min, y_min, x_max, y_max]);
            scores.push(max_score);
            class_ids.push(class_id);
        }
    }

    // 4. Apply NMS to get the indices of the boxes to keep
    const picked_indices = nonMaxSuppression(boxes, scores, IOU_THRESHOLD);

    // 5. Format the final results
    const final_detections = picked_indices.map((index) => ({
        box: boxes[index], // Bounding box coordinates [x_min, y_min, x_max, y_max]
        score: scores[index],
        class_id: class_ids[index],
        label: CLASSES[class_ids[index]], // Get the human-readable label
    }));

    return final_detections;
}
