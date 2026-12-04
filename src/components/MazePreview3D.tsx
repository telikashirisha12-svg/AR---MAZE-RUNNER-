import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface MazePreview3DProps {
  mazeLayout: number[][];
  heightClass?: string;
}

/**
 * Interactive 3D Maze Preview powered by Three.js.
 * Uses the app's dark teal, mint, cyan, and warm gold palette.
 * In Prompt 2, this same 3D maze builder will be anchored onto WebXR surfaces.
 */
export function MazePreview3D({
  mazeLayout,
  heightClass = 'h-64 sm:h-72',
}: MazePreview3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 260;

    // Scene & dark ambient background
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#101923');

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    const gridSize = mazeLayout.length;
    const distance = Math.max(7.5, gridSize * 1.45);
    camera.position.set(0, distance * 0.85, distance * 0.9);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Soft studio lighting
    const ambientLight = new THREE.AmbientLight('#C7F4E6', 1.15);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight('#D7FFF0', 1.7);
    directionalLight.position.set(6, 12, 8);
    directionalLight.castShadow = true;
    scene.add(directionalLight);

    // Group holding the entire 3D maze so we can rotate it smoothly
    const mazeGroup = new THREE.Group();
    scene.add(mazeGroup);

    const cellSize = 1;
    const offset = ((gridSize - 1) * cellSize) / 2;

    // Base board
    const boardGeo = new THREE.BoxGeometry(
      gridSize * cellSize + 0.5,
      0.3,
      gridSize * cellSize + 0.5
    );
    const boardMat = new THREE.MeshStandardMaterial({
      color: '#1A2A35',
      roughness: 0.52,
      metalness: 0.22,
    });
    const boardMesh = new THREE.Mesh(boardGeo, boardMat);
    boardMesh.position.y = -0.15;
    boardMesh.receiveShadow = true;
    mazeGroup.add(boardMesh);

    // Shared materials
    const wallMat = new THREE.MeshStandardMaterial({
      color: '#54CDAA',
      roughness: 0.38,
      metalness: 0.16,
      emissive: '#0A5B49',
      emissiveIntensity: 0.12,
    });
    const startMat = new THREE.MeshStandardMaterial({
      color: '#65D8FF',
      roughness: 0.3,
      emissive: '#154D68',
      emissiveIntensity: 0.32,
    });
    const goalMat = new THREE.MeshStandardMaterial({
      color: '#FFD36B',
      roughness: 0.25,
      emissive: '#B87A13',
      emissiveIntensity: 0.48,
    });

    const wallGeo = new THREE.BoxGeometry(0.92, 0.75, 0.92);
    const runnerGeo = new THREE.SphereGeometry(0.32, 24, 24);
    const goalGeo = new THREE.OctahedronGeometry(0.34, 0);

    let goalMesh: THREE.Mesh | null = null;

    mazeLayout.forEach((row, rIdx) => {
      row.forEach((cell, cIdx) => {
        const x = cIdx * cellSize - offset;
        const z = rIdx * cellSize - offset;

        if (cell === 1) {
          const wall = new THREE.Mesh(wallGeo, wallMat);
          wall.position.set(x, 0.375, z);
          wall.castShadow = true;
          wall.receiveShadow = true;
          mazeGroup.add(wall);
        } else if (cell === 2) {
          const runner = new THREE.Mesh(runnerGeo, startMat);
          runner.position.set(x, 0.36, z);
          runner.castShadow = true;
          mazeGroup.add(runner);
        } else if (cell === 3) {
          const goal = new THREE.Mesh(goalGeo, goalMat);
          goal.position.set(x, 0.48, z);
          goal.castShadow = true;
          goalMesh = goal;
          mazeGroup.add(goal);
        }
      });
    });

    // Pointer drag rotation for interactive inspection
    let isDragging = false;
    let prevX = 0;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      prevX = e.clientX;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const deltaX = e.clientX - prevX;
      prevX = e.clientX;
      mazeGroup.rotation.y += deltaX * 0.01;
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    const dom = renderer.domElement;
    dom.style.touchAction = 'none';
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    // Resize observer for responsive container
    const handleResize = () => {
      if (!container) return;
      const nextW = container.clientWidth;
      const nextH = container.clientHeight;
      if (nextW === 0 || nextH === 0) return;
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
    };

    window.addEventListener('resize', handleResize);

    // Animation loop
    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      if (!isDragging) {
        mazeGroup.rotation.y += 0.004;
      }
      if (goalMesh) {
        goalMesh.rotation.y = elapsed * 1.6;
        goalMesh.position.y = 0.48 + Math.sin(elapsed * 2.5) * 0.08;
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, [mazeLayout]);

  return (
    <div className="relative overflow-hidden rounded-2xl bg-[#101923] ring-1 ring-[#6EDBB8]/25 shadow-[0_16px_40px_rgba(16,25,35,0.2)]">
      <div ref={containerRef} className={`w-full ${heightClass}`} />
      <span className="pointer-events-none absolute bottom-3 right-3 rounded-full border border-white/15 bg-[#101923]/80 px-3 py-1.5 text-[11px] font-semibold text-white/85 shadow-sm backdrop-blur-md">
        Drag to rotate 3D maze
      </span>
    </div>
  );
}
