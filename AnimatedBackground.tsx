import React, { useRef, useEffect } from 'react';

// Since three.js is loaded from a CDN, we need to declare the THREE global variable
declare const THREE: any;

// FIX: Declare the THREE namespace to provide types for Mesh and Material, resolving the "Cannot find namespace 'THREE'" error.
declare namespace THREE {
  type Mesh = any;
  type Material = any;
}

interface AnimatedBackgroundProps {
  theme: string;
}

const AnimatedBackground: React.FC<AnimatedBackgroundProps> = ({ theme }) => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mountRef.current || typeof THREE === 'undefined') return;

    const currentMount = mountRef.current;

    // Scene
    const scene = new THREE.Scene();

    // Camera
    const camera = new THREE.PerspectiveCamera(75, currentMount.clientWidth / currentMount.clientHeight, 0.1, 1000);
    camera.position.z = 5;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    currentMount.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(theme === 'dark' ? 0x404040 : 0xaaaaaa, 1);
    scene.add(ambientLight);

    const pointLight1 = new THREE.PointLight(0xffffff, 0.5);
    pointLight1.position.set(10, 10, 10);
    scene.add(pointLight1);
    
    const pointLight2 = new THREE.PointLight(theme === 'dark' ? 0x8888ff : 0xffff88, 0.7);
    pointLight2.position.set(-10, -5, 5);
    scene.add(pointLight2);


    // Objects
    const geometry = new THREE.IcosahedronGeometry(1, 0);
    const objects: THREE.Mesh[] = [];
    const numObjects = 15;

    for (let i = 0; i < numObjects; i++) {
        const material = new THREE.MeshStandardMaterial({
            color: theme === 'dark' ? new THREE.Color(0x334155) : new THREE.Color(0xe2e8f0),
            roughness: 0.5,
            metalness: 0.1,
            flatShading: true,
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(
            (Math.random() - 0.5) * 20,
            (Math.random() - 0.5) * 20,
            (Math.random() - 0.5) * 10
        );
        mesh.rotation.set(
            Math.random() * Math.PI,
            Math.random() * Math.PI,
            Math.random() * Math.PI
        );
        const scale = 0.2 + Math.random() * 0.5;
        mesh.scale.set(scale, scale, scale);
        
        // Custom properties for animation
        (mesh as any).rotationSpeed = {
            x: (Math.random() - 0.5) * 0.005,
            y: (Math.random() - 0.5) * 0.005,
        };
        
        scene.add(mesh);
        objects.push(mesh);
    }
    
    // Mouse movement interaction
    let mouse = new THREE.Vector2();
    const handleMouseMove = (event: MouseEvent) => {
        mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    }
    window.addEventListener('mousemove', handleMouseMove);


    // Animation loop
    let animationFrameId: number;
    const animate = () => {
        animationFrameId = requestAnimationFrame(animate);

        objects.forEach(obj => {
            obj.rotation.x += (obj as any).rotationSpeed.x;
            obj.rotation.y += (obj as any).rotationSpeed.y;
        });
        
        // Animate camera based on mouse
        camera.position.x += (mouse.x * 2 - camera.position.x) * 0.02;
        camera.position.y += (-mouse.y * 2 - camera.position.y) * 0.02;
        camera.lookAt(scene.position);


        renderer.render(scene, camera);
    };
    animate();

    // Handle resize
    const handleResize = () => {
        if (!currentMount) return;
        camera.aspect = currentMount.clientWidth / currentMount.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(animationFrameId);
      if(currentMount && renderer.domElement) {
        currentMount.removeChild(renderer.domElement);
      }
      geometry.dispose();
      objects.forEach(obj => (obj.material as THREE.Material).dispose());
    };
  }, [theme]); // Rerun effect if theme changes

  return <div ref={mountRef} style={{
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    zIndex: 0
  }} />;
};

export default AnimatedBackground;