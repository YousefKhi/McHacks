"use client";

import { forwardRef, useImperativeHandle, useRef, useState, useEffect, Suspense } from "react";
import { Canvas, useThree, useFrame } from "@react-three/fiber";
import { OrbitControls, Grid, PerspectiveCamera, useGLTF, Center, Environment } from "@react-three/drei";
import * as THREE from "three";

export interface LightingSettings {
  ambientIntensity: number;
  directionalIntensity: number;
  pointLightIntensity: number;
  lightColor: string;
  environmentPreset: "studio" | "sunset" | "dawn" | "night" | "warehouse" | "forest" | "apartment" | "city" | "park" | "lobby";
  showEnvironment: boolean;
}

interface ThreeViewerProps {
  modelUrl: string | null;
  showGrid: boolean;
  showWireframe: boolean;
  lighting: LightingSettings;
}

interface ViewerRef {
  resetCamera: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
}

function Model({ url, wireframe }: { url: string; wireframe: boolean }) {
  const { scene } = useGLTF(url);
  const modelRef = useRef<THREE.Group>(null);

  useEffect(() => {
    // Clone the scene to avoid mutation issues
    scene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material) {
          const mat = child.material as THREE.MeshStandardMaterial;
          mat.wireframe = wireframe;
          mat.needsUpdate = true;
        }
      }
    });
  }, [scene, wireframe]);

  useFrame((state) => {
    if (modelRef.current) {
      modelRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.2) * 0.1;
    }
  });

  return (
    <Center>
      <group ref={modelRef}>
        <primitive object={scene} scale={2} />
      </group>
    </Center>
  );
}

function LoadingSpinner() {
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = state.clock.elapsedTime;
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.5;
    }
  });

  return (
    <mesh ref={meshRef}>
      <boxGeometry args={[0.5, 0.5, 0.5]} />
      <meshStandardMaterial color="#00d4ff" wireframe />
    </mesh>
  );
}

function CameraController({ cameraRef }: { cameraRef: React.RefObject<ViewerRef | null> }) {
  const { camera } = useThree();
  const controlsRef = useRef<any>(null);

  useImperativeHandle(cameraRef, () => ({
    resetCamera: () => {
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.position.set(5, 5, 5);
        camera.lookAt(0, 0, 0);
      }
      controlsRef.current?.reset();
    },
    zoomIn: () => {
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.position.multiplyScalar(0.8);
      }
    },
    zoomOut: () => {
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.position.multiplyScalar(1.2);
      }
    },
  }));

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.05}
      minDistance={1}
      maxDistance={50}
    />
  );
}

// Set scene background
function SceneBackground() {
  const { scene } = useThree();
  useEffect(() => {
    scene.background = new THREE.Color("#0a0a0f");
  }, [scene]);
  return null;
}

function Scene({
  modelUrl,
  showGrid,
  showWireframe,
  lighting,
  cameraRef,
}: {
  modelUrl: string | null;
  showGrid: boolean;
  showWireframe: boolean;
  lighting: LightingSettings;
  cameraRef: React.RefObject<ViewerRef | null>;
}) {
  return (
    <>
      <SceneBackground />
      <PerspectiveCamera makeDefault position={[5, 5, 5]} fov={50} />
      <CameraController cameraRef={cameraRef} />

      {/* Lighting */}
      <ambientLight intensity={lighting.ambientIntensity} color={lighting.lightColor} />
      <directionalLight 
        position={[10, 10, 5]} 
        intensity={lighting.directionalIntensity} 
        color={lighting.lightColor}
        castShadow 
      />
      <directionalLight 
        position={[-10, -10, -5]} 
        intensity={lighting.directionalIntensity * 0.4} 
        color={lighting.lightColor}
      />
      <pointLight 
        position={[0, 10, 0]} 
        intensity={lighting.pointLightIntensity} 
        color={lighting.lightColor}
      />

      {/* Environment map for reflections - wrapped in Suspense */}
      {lighting.showEnvironment && (
        <Suspense fallback={null}>
          <Environment preset={lighting.environmentPreset} background={false} />
        </Suspense>
      )}

      {showGrid && (
        <Grid
          args={[20, 20]}
          cellSize={1}
          cellThickness={0.5}
          cellColor="#27272a"
          sectionSize={5}
          sectionThickness={1}
          sectionColor="#3f3f46"
          fadeDistance={30}
          followCamera={false}
          infiniteGrid
        />
      )}

      {modelUrl && (
        <Suspense fallback={<LoadingSpinner />}>
          <Model url={modelUrl} wireframe={showWireframe} />
        </Suspense>
      )}

      <axesHelper args={[1]} position={[-8, 0.01, -8]} />
    </>
  );
}

const ThreeViewer = forwardRef<ViewerRef, ThreeViewerProps>(
  ({ modelUrl, showGrid, showWireframe, lighting }, ref) => {
    const internalRef = useRef<ViewerRef | null>(null);
    const [key, setKey] = useState(0);
    const [error, setError] = useState<string | null>(null);

    useImperativeHandle(ref, () => ({
      resetCamera: () => internalRef.current?.resetCamera(),
      zoomIn: () => internalRef.current?.zoomIn(),
      zoomOut: () => internalRef.current?.zoomOut(),
    }));

    useEffect(() => {
      if (modelUrl) {
        setKey(prev => prev + 1);
        setError(null);
      }
    }, [modelUrl]);

    if (error) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-[#0a0a0f] text-red-500">
          <p>Error loading viewer: {error}</p>
        </div>
      );
    }

    return (
      <Canvas
        key={key}
        shadows
        gl={{ 
          antialias: true, 
          alpha: false,
          powerPreference: "high-performance",
          failIfMajorPerformanceCaveat: false,
        }}
        onCreated={({ gl }) => {
          gl.setClearColor(new THREE.Color("#0a0a0f"));
        }}
        onError={(e) => {
          console.error("Canvas error:", e);
          setError("WebGL context error");
        }}
      >
        <Scene
          modelUrl={modelUrl}
          showGrid={showGrid}
          showWireframe={showWireframe}
          lighting={lighting}
          cameraRef={internalRef}
        />
      </Canvas>
    );
  }
);

ThreeViewer.displayName = "ThreeViewer";

export default ThreeViewer;
