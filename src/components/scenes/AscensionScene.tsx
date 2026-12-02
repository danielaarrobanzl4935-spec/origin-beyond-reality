'use client';

import { useRef, useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { useStore } from '@/store';

export function AscensionScene() {
  const { setProgress } = useStore();
  const { scene, camera, gl } = useThree();
  const atmosphereRef = useRef<THREE.Mesh | null>(null);
  const cloudsRef = useRef<THREE.Points | null>(null);
  const starsRef = useRef<THREE.Points | null>(null);
  const planetsRef = useRef<THREE.Group | null>(null);
  const progressRef = useRef(0);
  const phaseRef = useRef(0);
  const startTimeRef = useRef(performance.now());

  const atmosphereGeometry = useMemo(() => new THREE.SphereGeometry(100, 64, 64), []);

  const atmosphereMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vWorldPosition;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uProgress;
        varying vec3 vNormal;
        varying vec3 vWorldPosition;

        void main() {
          float fresnel = pow(1.0 - max(dot(normalize(vNormal), vec3(0.0, 1.0, 0.0)), 0.0), 3.0);
          float atmosphere = pow(1.0 - length(vWorldPosition) / 100.0, 2.0);

          vec3 color = mix(
            vec3(0.05, 0.1, 0.2),
            vec3(0.2, 0.4, 0.8),
            fresnel * atmosphere
          );

          color += vec3(0.0, 0.5, 1.0) * fresnel * 0.5;

          float alpha = atmosphere * fresnel * 0.6 * uProgress;
          gl_FragColor = vec4(color, alpha);
        }
      `,
      transparent: true,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 1 },
      },
    });
  }, []);

  const cloudGeometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const count = 3000;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const opacities = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const radius = 105 + Math.random() * 10;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.3;
      positions[i * 3 + 2] = radius * Math.cos(phi);

      sizes[i] = 5 + Math.random() * 10;
      opacities[i] = 0.1 + Math.random() * 0.3;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aOpacity', new THREE.BufferAttribute(opacities, 1));

    return geo;
  }, []);

  const cloudMaterial = useMemo(() => {
    return new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1,
      vertexColors: false,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      blending: THREE.NormalBlending,
      sizeAttenuation: true,
      map: new THREE.CanvasTexture((() => {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d')!;
        ctx.beginPath();
        ctx.arc(32, 32, 32, 0, Math.PI * 2);
        const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        gradient.addColorStop(0, 'rgba(255,255,255,1)');
        gradient.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gradient;
        ctx.fill();
        return canvas;
      })()),
    });
  }, []);

  const starGeometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const count = 10000;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const radius = 200 + Math.random() * 800;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      const temp = Math.random();
      if (temp < 0.4) {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 0.9; colors[i * 3 + 2] = 0.7;
      } else if (temp < 0.7) {
        colors[i * 3] = 0.7; colors[i * 3 + 1] = 0.8; colors[i * 3 + 2] = 1.0;
      } else if (temp < 0.9) {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 0.6; colors[i * 3 + 2] = 0.4;
      } else {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 1.0; colors[i * 3 + 2] = 1.0;
      }

      sizes[i] = 0.5 + Math.random() * 2;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    return geo;
  }, []);

  const starMaterial = useMemo(() => {
    return new THREE.PointsMaterial({
      size: 1,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
  }, []);

  const planetGeometry = useMemo(() => {
    const group = new THREE.Group();

    const planetData = [
      { radius: 8, distance: 150, color: 0x4a90d9, rings: false, speed: 0.001 },
      { radius: 12, distance: 250, color: 0xd94a4a, rings: true, ringColor: 0xccaa88, speed: 0.0005 },
      { radius: 6, distance: 400, color: 0x88cc88, rings: false, speed: 0.0008 },
      { radius: 15, distance: 600, color: 0xcc8844, rings: true, ringColor: 0xeeccaa, speed: 0.0003 },
      { radius: 5, distance: 800, color: 0x88aaff, rings: false, speed: 0.0012 },
    ];

    planetData.forEach((data, i) => {
      const planetGroup = new THREE.Group();

      const planetGeo = new THREE.SphereGeometry(data.radius, 32, 32);
      const planetMat = new THREE.MeshStandardMaterial({
        color: data.color,
        roughness: 0.7,
        metalness: 0.1,
      });
      const planet = new THREE.Mesh(planetGeo, planetMat);
      planet.castShadow = true;
      planet.receiveShadow = true;
      planetGroup.add(planet);

      if (data.rings) {
        const ringGeo = new THREE.RingGeometry(data.radius * 1.3, data.radius * 2, 64);
        const ringMat = new THREE.MeshBasicMaterial({
          color: data.ringColor,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.4,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.rotation.z = Math.random() * 0.3;
        planetGroup.add(ring);
      }

      planetGroup.position.x = data.distance;
      planetGroup.userData = { distance: data.distance, speed: data.speed, angle: Math.random() * Math.PI * 2 };
      group.add(planetGroup);
    });

    return group;
  }, []);

  useEffect(() => {
    const atmosphere = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial);
    scene.add(atmosphere);
    atmosphereRef.current = atmosphere;

    const clouds = new THREE.Points(cloudGeometry, cloudMaterial);
    scene.add(clouds);
    cloudsRef.current = clouds;

    const stars = new THREE.Points(starGeometry, starMaterial);
    stars.frustumCulled = false;
    scene.add(stars);
    starsRef.current = stars;

    const planets = planetGeometry.clone(true);
    scene.add(planets);
    planetsRef.current = planets;

    camera.position.set(0, 20, 50);
    camera.lookAt(0, 0, 0);

    gsap.to(progressRef, { current: 1, duration: 3, ease: 'power2.out' });

    return () => {
      scene.remove(atmosphere);
      scene.remove(clouds);
      scene.remove(stars);
      scene.remove(planets);
      atmosphereGeometry.dispose();
      atmosphereMaterial.dispose();
      cloudGeometry.dispose();
      cloudMaterial.dispose();
      starGeometry.dispose();
      starMaterial.dispose();
    };
  }, [atmosphereGeometry, atmosphereMaterial, cloudGeometry, cloudMaterial, starGeometry, starMaterial, scene, camera, planetGeometry]);

  useFrame((state, delta) => {
    const elapsed = (performance.now() - startTimeRef.current) / 1000;
    phaseRef.current = Math.min(1, elapsed / 40);

    const progress = phaseRef.current;

    const smoothstep = (edge0: number, edge1: number, x: number) => {
      const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
      return t * t * (3 - 2 * t);
    };

    if (atmosphereMaterial) {
      atmosphereMaterial.uniforms.uTime.value = elapsed;
      atmosphereMaterial.uniforms.uProgress.value = 1 - smoothstep(0.3, 0.6, progress);
    }

    if (atmosphereRef.current) {
      atmosphereRef.current.scale.setScalar(1 + progress * 2);
    }

    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += delta * 0.001;
      cloudsRef.current.position.y = -progress * 50;
      const cloudMat = cloudsRef.current.material as THREE.PointsMaterial;
      cloudMat.opacity = 0.3 * (1 - smoothstep(0.2, 0.5, progress));
    }

    if (starsRef.current) {
      starsRef.current.rotation.y += delta * 0.0002;
      const starMat = starsRef.current.material as THREE.PointsMaterial;
      starMat.opacity = smoothstep(0.3, 0.7, progress);
    }

    if (planetsRef.current) {
      planetsRef.current.children.forEach((planetGroup: any) => {
        const { distance, speed, angle } = planetGroup.userData;
        planetGroup.userData.angle += speed * delta * 60;
        planetGroup.position.x = Math.cos(planetGroup.userData.angle) * distance;
        planetGroup.position.z = Math.sin(planetGroup.userData.angle) * distance;
        planetGroup.rotation.y += delta * 0.01;
      });
      planetsRef.current.visible = progress > 0.4;
    }

    const altitude = 20 + progress * 500;
    const lookAhead = progress * 200;

    camera.position.y = altitude;
    camera.position.z = 50 - progress * 300;
    camera.lookAt(0, Math.max(0, 20 - progress * 100), -lookAhead);
    (camera as THREE.PerspectiveCamera).fov = THREE.MathUtils.lerp(60, 45, progress);
    camera.updateProjectionMatrix();

    gl.setClearColor(0x000000, 1);

    setProgress(progress);
  });

  return (
    <>
      <mesh geometry={atmosphereGeometry} material={atmosphereMaterial} />
      <points geometry={cloudGeometry} material={cloudMaterial} />
      <points geometry={starGeometry} material={starMaterial} />
      <group ref={planetsRef} />
    </>
  );
}