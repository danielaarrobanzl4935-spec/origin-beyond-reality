'use client';

import { useRef, useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { useStore } from '@/store';

const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

export function BeyondScene() {
  const { setProgress } = useStore();
  const { scene, camera, gl } = useThree();
  const islandsRef = useRef<THREE.Group | null>(null);
  const portalsRef = useRef<THREE.Group | null>(null);
  const particlesRef = useRef<THREE.Points | null>(null);
  const mirrorsRef = useRef<THREE.Group | null>(null);
  const progressRef = useRef(0);
  const startTimeRef = useRef(performance.now());

  const islandGeometry = useMemo(() => {
    const group = new THREE.Group();

    const islandData = [
      { pos: [0, 0, 0], radius: 15, height: 8, color: 0x223355 },
      { pos: [-40, -5, -30], radius: 10, height: 6, color: 0x332255 },
      { pos: [50, 3, -50], radius: 12, height: 7, color: 0x225533 },
      { pos: [-60, -8, 40], radius: 8, height: 5, color: 0x552233 },
      { pos: [30, 10, 60], radius: 9, height: 6, color: 0x443366 },
    ];

    islandData.forEach((data, i) => {
      const islandGroup = new THREE.Group();

      const baseGeo = new THREE.ConeGeometry(data.radius, data.height, 8, 4, true);
      const baseMat = new THREE.MeshStandardMaterial({
        color: data.color,
        roughness: 0.8,
        metalness: 0.1,
      });
      const base = new THREE.Mesh(baseGeo, baseMat);
      base.position.y = -data.height / 2;
      base.castShadow = true;
      base.receiveShadow = true;
      islandGroup.add(base);

      const topGeo = new THREE.CylinderGeometry(data.radius * 0.9, data.radius * 0.8, 2, 8);
      const topMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(data.color).multiplyScalar(1.3),
        roughness: 0.6,
        metalness: 0.2,
      });
      const top = new THREE.Mesh(topGeo, topMat);
      top.position.y = 1;
      top.castShadow = true;
      top.receiveShadow = true;
      islandGroup.add(top);

      const structGeo = new THREE.BoxGeometry(3, 8, 3);
      const structMat = new THREE.MeshStandardMaterial({
        color: 0x445577,
        roughness: 0.4,
        metalness: 0.5,
        emissive: 0x112244,
        emissiveIntensity: 0.2,
      });
      for (let s = 0; s < 3; s++) {
        const angle = (s / 3) * Math.PI * 2;
        const dist = data.radius * 0.5;
        const struct = new THREE.Mesh(structGeo, structMat);
        struct.position.set(
          Math.cos(angle) * dist,
          4,
          Math.sin(angle) * dist
        );
        struct.rotation.y = angle;
        struct.castShadow = true;
        islandGroup.add(struct);
      }

      const crystalGeo = new THREE.OctahedronGeometry(1.5, 1);
      const crystalMat = new THREE.MeshPhysicalMaterial({
        color: 0x88aaff,
        metalness: 0,
        roughness: 0,
        transmission: 0.8,
        thickness: 1,
        clearcoat: 1,
        clearcoatRoughness: 0,
        ior: 1.5,
        emissive: 0x002244,
        emissiveIntensity: 0.5,
      });
      const crystal = new THREE.Mesh(crystalGeo, crystalMat);
      crystal.position.y = 12;
      crystal.castShadow = true;
      islandGroup.add(crystal);

      islandGroup.position.set(data.pos[0], data.pos[1], data.pos[2]);
      islandGroup.userData = { floatOffset: Math.random() * Math.PI * 2, floatSpeed: 0.3 + Math.random() * 0.2 };
      group.add(islandGroup);
    });

    return group;
  }, []);

  const portalGeometry = useMemo(() => {
    const group = new THREE.Group();

    const portalData = [
      { pos: [0, 10, -40], size: 8, color: 0x00ffff },
      { pos: [-50, 5, 20], size: 6, color: 0xff00ff },
      { pos: [60, 15, 10], size: 7, color: 0xffff00 },
      { pos: [-20, 20, -60], size: 5, color: 0xff8800 },
    ];

    portalData.forEach((data, i) => {
      const portalGroup = new THREE.Group();

      const ringGeo = new THREE.TorusGeometry(data.size, 0.5, 16, 64);
      const ringMat = new THREE.MeshBasicMaterial({
        color: data.color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.8,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      portalGroup.add(ring);

      const innerGeo = new THREE.RingGeometry(0.5, data.size - 0.5, 64);
      const innerMat = new THREE.ShaderMaterial({
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uColor;
          varying vec2 vUv;
          void main() {
            float dist = length(vUv - 0.5) * 2.0;
            float swirl = sin(uTime * 2.0 + dist * 10.0 - atan(vUv.y - 0.5, vUv.x - 0.5) * 3.0) * 0.5 + 0.5;
            float alpha = smoothstep(1.0, 0.0, dist) * swirl * 0.8;
            vec3 color = uColor * (1.0 + swirl * 0.5);
            gl_FragColor = vec4(color, alpha);
          }
        `,
        transparent: true,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color(data.color) },
        },
      });
      const inner = new THREE.Mesh(innerGeo, innerMat);
      inner.rotation.x = -Math.PI / 2;
      portalGroup.add(inner);

      const particlesGeo = new THREE.BufferGeometry();
      const count = 200;
      const positions = new Float32Array(count * 3);
      const sizes = new Float32Array(count);
      const angles = new Float32Array(count);

      for (let p = 0; p < count; p++) {
        const r = Math.random() * data.size;
        const a = Math.random() * Math.PI * 2;
        positions[p * 3] = Math.cos(a) * r;
        positions[p * 3 + 1] = (Math.random() - 0.5) * 2;
        positions[p * 3 + 2] = Math.sin(a) * r;
        sizes[p] = 0.1 + Math.random() * 0.3;
        angles[p] = a;
      }

      particlesGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      particlesGeo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
      particlesGeo.setAttribute('aAngle', new THREE.BufferAttribute(angles, 1));

      const particlesMat = new THREE.PointsMaterial({
        color: data.color,
        size: 1,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      });
      const particles = new THREE.Points(particlesGeo, particlesMat);
      portalGroup.add(particles);

      portalGroup.position.set(data.pos[0], data.pos[1], data.pos[2]);
      portalGroup.userData = { rotationSpeed: 0.1 + Math.random() * 0.1, particles, particlesGeo };
      group.add(portalGroup);
    });

    return group;
  }, []);

  const particleGeometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const count = 5000;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const velocities = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const radius = 50 + Math.random() * 100;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      const colorChoice = Math.random();
      if (colorChoice < 0.25) {
        colors[i * 3] = 0.0; colors[i * 3 + 1] = 1.0; colors[i * 3 + 2] = 1.0;
      } else if (colorChoice < 0.5) {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 0.0; colors[i * 3 + 2] = 1.0;
      } else if (colorChoice < 0.75) {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 1.0; colors[i * 3 + 2] = 0.0;
      } else {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 0.5; colors[i * 3 + 2] = 0.0;
      }

      sizes[i] = 0.2 + Math.random() * 0.8;

      velocities[i * 3] = (Math.random() - 0.5) * 0.02;
      velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.02;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.02;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('velocity', new THREE.BufferAttribute(velocities, 3));

    return geo;
  }, []);

  const particleMaterial = useMemo(() => {
    return new THREE.PointsMaterial({
      size: 1,
      vertexColors: true,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
  }, []);

  const mirrorGeometry = useMemo(() => {
    const group = new THREE.Group();

    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const distance = 80;
      const mirrorGroup = new THREE.Group();

      const frameGeo = new THREE.BoxGeometry(12, 16, 0.5);
      const frameMat = new THREE.MeshStandardMaterial({
        color: 0x222233,
        roughness: 0.3,
        metalness: 0.8,
      });
      const frame = new THREE.Mesh(frameGeo, frameMat);
      frame.castShadow = true;
      mirrorGroup.add(frame);

      const glassGeo = new THREE.PlaneGeometry(11, 15);
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0x001122,
        metalness: 1,
        roughness: 0,
        envMapIntensity: 2,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
      });
      const glass = new THREE.Mesh(glassGeo, glassMat);
      glass.position.z = 0.3;
      mirrorGroup.add(glass);

      mirrorGroup.position.set(
        Math.cos(angle) * distance,
        5,
        Math.sin(angle) * distance
      );
      mirrorGroup.lookAt(0, 5, 0);
      mirrorGroup.userData = { angle, distance };
      group.add(mirrorGroup);
    }

    return group;
  }, []);

  useEffect(() => {
    const islands = islandGeometry.clone(true);
    scene.add(islands);
    islandsRef.current = islands;

    const portals = portalGeometry.clone(true);
    scene.add(portals);
    portalsRef.current = portals;

    const particles = new THREE.Points(particleGeometry, particleMaterial);
    particles.frustumCulled = false;
    scene.add(particles);
    particlesRef.current = particles;

    const mirrors = mirrorGeometry.clone(true);
    scene.add(mirrors);
    mirrorsRef.current = mirrors;

    camera.position.set(0, 15, 50);
    camera.lookAt(0, 5, 0);

    gsap.to(progressRef, { current: 1, duration: 3, ease: 'power2.out' });

    return () => {
      scene.remove(islands);
      scene.remove(portals);
      scene.remove(particles);
      scene.remove(mirrors);
      particleGeometry.dispose();
      particleMaterial.dispose();
    };
  }, [islandGeometry, portalGeometry, particleGeometry, particleMaterial, scene, camera, mirrorGeometry]);

  useFrame((state, delta) => {
    const elapsed = (performance.now() - startTimeRef.current) / 1000;
    const progress = Math.min(1, elapsed / 40);

    if (islandsRef.current) {
      islandsRef.current.children.forEach((island: any) => {
        const { floatOffset, floatSpeed } = island.userData;
        island.position.y = Math.sin(elapsed * floatSpeed + floatOffset) * 0.5;
        island.rotation.y += delta * 0.002;
      });
    }

    if (portalsRef.current) {
      portalsRef.current.children.forEach((portal: any) => {
        const { rotationSpeed, particles, particlesGeo } = portal.userData;
        portal.rotation.z += delta * rotationSpeed;
        portal.rotation.y += delta * rotationSpeed * 0.5;

        if (particles && particlesGeo) {
          const positions = particlesGeo.attributes.position.array as Float32Array;
          const angles = particlesGeo.attributes.aAngle.array as Float32Array;
          const count = positions.length / 3;

          for (let i = 0; i < count; i++) {
            angles[i] += delta * rotationSpeed * 2;
            const r = Math.sqrt(positions[i * 3] ** 2 + positions[i * 3 + 2] ** 2);
            positions[i * 3] = Math.cos(angles[i]) * r;
            positions[i * 3 + 2] = Math.sin(angles[i]) * r;
            positions[i * 3 + 1] += delta * 0.5;
            if (positions[i * 3 + 1] > 5) positions[i * 3 + 1] = -2;
          }
          particlesGeo.attributes.position.needsUpdate = true;
          particlesGeo.attributes.aAngle.needsUpdate = true;
        }

        portal.children.forEach((child: any) => {
          if (child.material && child.material.uniforms) {
            child.material.uniforms.uTime.value = elapsed;
          }
        });
      });
    }

    if (particlesRef.current) {
      const positions = particlesRef.current.geometry.attributes.position.array as Float32Array;
      const velocities = particlesRef.current.geometry.attributes.velocity.array as Float32Array;
      const count = positions.length / 3;

      for (let i = 0; i < count; i++) {
        positions[i * 3] += velocities[i * 3];
        positions[i * 3 + 1] += velocities[i * 3 + 1];
        positions[i * 3 + 2] += velocities[i * 3 + 2];

        const dist = Math.sqrt(positions[i * 3] ** 2 + positions[i * 3 + 1] ** 2 + positions[i * 3 + 2] ** 2);
        if (dist > 200) {
          const r = 50 + Math.random() * 50;
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
          positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
          positions[i * 3 + 2] = r * Math.cos(phi);
        }
      }
      particlesRef.current.geometry.attributes.position.needsUpdate = true;
      particlesRef.current.rotation.y += delta * 0.0005;
    }

    if (mirrorsRef.current) {
      mirrorsRef.current.children.forEach((mirror: any) => {
        const { angle, distance } = mirror.userData;
        const newAngle = angle + elapsed * 0.02;
        mirror.position.x = Math.cos(newAngle) * distance;
        mirror.position.z = Math.sin(newAngle) * distance;
        mirror.lookAt(0, 5, 0);
      });
    }

    camera.position.y = 15 + Math.sin(elapsed * 0.05) * 3;
    camera.position.x = Math.sin(elapsed * 0.03) * 10;
    camera.lookAt(0, 5, 0);

    setProgress(progress);
  });

  return (
    <>
      <group ref={islandsRef} />
      <group ref={portalsRef} />
      <points geometry={particleGeometry} material={particleMaterial} />
      <group ref={mirrorsRef} />
    </>
  );
}