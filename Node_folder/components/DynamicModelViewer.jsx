import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { useGLTF, OrbitControls } from '@react-three/drei';

// Replace with your actual model URL
const MODEL_URL = "YOUR_MODEL_GLB_URL_FROM_JSON"; 

function Model() {
  // useGLTF is a helper from @react-three/drei to load GLB/GLTF files
  // It handles loading the model's geometry and materials
  const gltf = useGLTF(MODEL_URL, true); 

  // The <primitive> component renders the loaded scene/model
  return (
    <primitive object={gltf.scene} scale={1} /> // Adjust scale as needed
  );
}

export default function ModelViewer() {
  return (
    <div style={{ width: '100%', height: '500px' }}>
      {/* The Canvas sets up the 3D scene, camera, and renderer */}
      <Canvas camera={{ position: [5, 5, 5] }}> 
        {/* Suspense is required for components that use async operations like useGLTF */}
        <Suspense fallback={null}>
          <Model />

          {/* Lighting for the scene */}
          <ambientLight intensity={0.5} />
          <spotLight position={[10, 10, 10]} angle={0.15} penumbra={1} castShadow />
          
          {/* OrbitControls allows the user to pan, zoom, and rotate the model */}
          <OrbitControls enableZoom={true} enablePan={true} />
        </Suspense>
      </Canvas>
    </div>
  );
}