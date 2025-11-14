import axios from "axios";
import { NextResponse } from "next/server";
export async function POST(request) {
    const imgdata = await request.json();
    const headers = { Authorization: `Bearer ${process.env.model}` };
    const payload = {
        image_url: imgdata,
        enable_pbr: true,
        should_remesh: true,
        should_texture: true,
    };

    try {
        const data = await axios.post(
            "https://api.meshy.ai/openapi/v1/image-to-3d",
            payload,
            { headers }
        );
        console.log(data)
        return NextResponse.json({
            success: true,
            data: data,
        });
    } catch (error) {
        console.error(error);
        return NextResponse.json({
            success: false,
            messsage: "some error occure",
        });
    }
}

