// app/api/detect/route.js

import * as ort from 'onnxruntime-node';
import * as path from 'path';
// Assuming your utility path is correct
import { preprocessImage, postprocessResults } from '../../utils/yoloHelpers.js'; 
import { NextResponse } from 'next/server'; // Essential for App Router responses

// --- CRITICAL Next.js App Router Configuration ---
// Setting the max body size for Base64 image uploads
export const config = {
  api: {
    bodyParser: {
      sizeLimit: '50mb', 
    },
  },
};

let session = null; 
// Model loading logic remains outside the handler for efficiency
async function loadModel() {
    if (!session) {
        const modelPath = path.join(process.cwd(), 'public', 'models', 'yolov8n.onnx');
        try {
            session = await ort.InferenceSession.create(modelPath);
            console.log('✅ ONNX Model loaded and ready for inference.');
        } catch (e) {
            console.error('❌ Failed to load ONNX model:', e);
            throw new Error('Model initialization failed.');
        }
    }
}

// 3. The CORRECT Next.js App Router POST Handler
export async function POST(request) { // Function name must be POST
    try {
        await loadModel(); // Ensure model is loaded

        // App Router uses request.json() to get the body
        const body = await request.json(); 
        const base64String = body.imageBase64;

        if (!base64String) {
            return NextResponse.json({ success: false, message: 'Missing imageBase64.' }, { status: 400 });
        }

        // --- Execute Pipeline (Remains the same) ---
        const imageBuffer = Buffer.from(base64String, 'base64');
        const inputTensor = await preprocessImage(imageBuffer);
        
        const inputName = session.inputNames[0];
        const feeds = { [inputName]: inputTensor };
        const results = await session.run(feeds);
        
        const detections = postprocessResults(results);
        console.log(detections)

        // App Router uses NextResponse.json()
        return NextResponse.json({
            success: true,
            detections: detections
        });

    } catch (error) {
        console.error('❌ Detection API Error:', error);
        // Use NextResponse to return the error status
        return NextResponse.json({ 
            success: false, 
            message: 'Failed to run detection pipeline', 
            error: error.message 
        }, { status: 500 });
    }
}