"use client"
import dynamic from 'next/dynamic';

// Dynamically import the ModelViewer component with SSR disabled
const DynamicModelViewer = dynamic(
  () => import('./DynamicModelViewer'),
  { 
    ssr: false, // This is crucial for client-side rendering libraries
    loading: () => <p>Loading 3D model...</p>,
  }
);

export default function ThreeScene() {
  return (
    <div>
        <h1>My Meshy.ai 3D Model</h1>
        <DynamicModelViewer />
        <p>This model was loaded from the GLB URL provided in the JSON.</p>
    </div>
  );
}