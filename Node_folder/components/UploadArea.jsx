"use client";
import React, { useState } from "react";
import { RiDragDropLine } from "react-icons/ri";
import { FaFolderOpen } from "react-icons/fa";
import axios from "axios";

const UploadArea = () => {
    const [image, setImage] = useState(null);

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        setImage(file);
    };

    const uploadAndDetect = async () => {
        if (!image) {
            alert("Please upload an image first");
            return;
        }

        const reader = new FileReader();

        reader.onloadend = async () => {
            console.log(reader.result);
            const base64 = reader.result.split(",")[1];

            // const res = await fetch("/api/detect", {
            //     method: "POST",
            //     headers: { "Content-Type": "application/json" },
            //     body: JSON.stringify({ imageBase64: base64 }),
            // });

            const res_model = await axios.post(
                "/api/createmodel",
                {
                    imgdata: reader.result,
                },
                {
                    headers: { "Content-Type": "application/json" },
                }
            );

            const model_data = await res_model.json();
            // const data = await res.json();

            console.log(model_data);
            // console.log(data);
        };
        reader.readAsDataURL(image);
    };

    return (
        <>
            <div className="w-1/2 h-[400px] bg-gray-900 rounded-2xl border border-gray-700 p-4">
                <input
                    type="file"
                    id="file"
                    name="file"
                    hidden
                    onChange={handleFileChange}
                />
                <label
                    htmlFor="file"
                    className="border border-gray-700 w-full h-full rounded-xl flex justify-center items-center"
                >
                    <div className="w-1/2 h-full flex justify-center items-center text-7xl flex-col text-gray-600">
                        <FaFolderOpen />
                        <p className="text-2xl">Upload from device</p>
                    </div>
                    <span className="w-0.5 bg-gray-800 h-5/6"></span>
                    <div className="w-1/2 h-full flex justify-center items-center text-7xl flex-col text-gray-600">
                        <RiDragDropLine />
                        <p className="text-2xl">Drag and Drop</p>
                    </div>
                </label>
            </div>
            <button
                className="mt-10 text-4xl text-gray-300 bg-gray-800 rounded-xl p-[10px_30px]"
                onClick={uploadAndDetect}
            >
                Upload
            </button>
        </>
    );
};

export default UploadArea;
