'use client';

import { useRef, useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { useStore } from '@/store';

const vertexShader = `
uniform float uTime;
uniform float uProgress;

varying vec3 vWorldPosition;
varying vec2 vUv;
varying vec3 vNormal;
varying float vElevation;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p, int octaves) {
  float value = 0.0;
  float amplitude = 0.5;
  float frequency = 1.0;
  for (int i = 0; i < 8; i++) {
    if (i >= octaves) break;
    value += amplitude * noise(p * frequency);
    amplitude *= 0.5;
    frequency *= 2.0;
  }
  return value;
}

float ridgeNoise(vec2 p, int octaves) {
  float value = 0.0;
  float amplitude = 0.5;
  float frequency = 1.0;
  for (int i = 0; i < 8; i++) {
    if (i >= octaves) break;
    float n = abs(noise(p * frequency));
    n = 1.0 - n;
    n = n * n;
    value += amplitude * n;
    amplitude *= 0.5;
    frequency *= 2.0;
  }
  return value;
}

void main() {
  vUv = uv;
  vNormal = normalize(normalMatrix * normal);

  vec2 uv = position.xz * 0.02;
  float elevation = fbm(uv, 6) * 50.0;
  elevation += ridgeNoise(uv * 2.0, 4) * 20.0;
  elevation += sin(uv.x * 3.0 + uTime * 0.1) * cos(uv.y * 3.0 + uTime * 0.1) * 5.0;

  vec3 pos = position;
  pos.y += elevation * uProgress;

  float slope = fbm(uv * 4.0, 3);
  vElevation = elevation + slope * 10.0;

  vWorldPosition = (modelMatrix * vec4(pos, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`;

const fragmentShader = `
uniform float uTime;
uniform vec3 uColorDeep;
uniform vec3 uColorMid;
uniform vec3 uColorHigh;
uniform vec3 uColorPeak;
uniform vec3 uGlowColor;
uniform float uGlowIntensity;

varying vec3 vWorldPosition;
varying vec2 vUv;
varying vec3 vNormal;
varying float vElevation;

void main() {
  float elevation = vElevation;
  float normalizedElevation = smoothstep(0.0, 80.0, elevation);

  vec3 color = mix(uColorDeep, uColorMid, smoothstep(0.1, 0.4, normalizedElevation));
  color = mix(color, uColorHigh, smoothstep(0.4, 0.7, normalizedElevation));
  color = mix(color, uColorPeak, smoothstep(0.7, 1.0, normalizedElevation));

  float fresnel = pow(1.0 - max(dot(normalize(vNormal), vec3(0.0, 1.0, 0.0)), 0.0), 2.0);
  color += uGlowColor * fresnel * uGlowIntensity;

  float slope = 1.0 - dot(normalize(vNormal), vec3(0.0, 1.0, 0.0));
  color *= 0.5 + 0.5 * slope;

  float atmosphericPerspective = smoothstep(100.0, 500.0, length(vWorldPosition));
  color = mix(color, vec3(0.05, 0.1, 0.2), atmosphericPerspective * 0.5);

  float shimmer = sin(vWorldPosition.x * 0.1 + uTime) * cos(vWorldPosition.z * 0.1 + uTime) * 0.02 + 1.0;
  color *= shimmer;

  gl_FragColor = vec4(color, 1.0);
}
`;

export function AwakeningScene() {
  const { currentChapter, setProgress } = useStore();
  const { scene, camera, gl } = useThree();
  const terrainRef = useRef<THREE.Mesh | null>(null);
  const astronautRef = useRef<THREE.Group | null>(null);
  const particlesRef = useRef<THREE.Points | null>(null);
  const progressRef = useRef(0);
  const startTimeRef = useRef(performance.now());

  const terrainGeometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(2000, 2000, 256, 256);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);

  const terrainMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 1 },
        uColorDeep: { value: new THREE.Color(0x050510) },
        uColorMid: { value: new THREE.Color(0x1a0a2e) },
        uColorHigh: { value: new THREE.Color(0x2d1b4e) },
        uColorPeak: { value: new THREE.Color(0x4a2c6a) },
        uGlowColor: { value: new THREE.Color(0x00d4ff) },
        uGlowIntensity: { value: 0.3 },
      },
      side: THREE.DoubleSide,
    });
  }, []);

  const astronautGeometry = useMemo(() => {
    const group = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.8,
      roughness: 0.2,
      emissive: 0x111122,
      emissiveIntensity: 0.3,
    });

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x88ccff,
      metalness: 0,
      roughness: 0,
      transmission: 0.9,
      thickness: 0.5,
      clearcoat: 1,
      clearcoatRoughness: 0,
      ior: 1.5,
    });

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      metalness: 1,
      roughness: 0.1,
    });

    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x1a1a2e,
      metalness: 0.5,
      roughness: 0.4,
    });

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.6, 1.2, 8, 16), bodyMat);
    torso.position.y = 1.5;
    torso.castShadow = true;
    group.add(torso);

    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.7, 32, 32), bodyMat);
    helmet.position.y = 2.6;
    helmet.scale.set(1, 1.1, 1);
    helmet.castShadow = true;
    group.add(helmet);

    const visor = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 32), glassMat);
    visor.position.y = 2.6;
    visor.scale.set(0.8, 0.7, 0.9);
    group.add(visor);

    const visorTrim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 16, 32), goldMat);
    visorTrim.position.y = 2.6;
    visorTrim.rotation.x = Math.PI / 2;
    group.add(visorTrim);

    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.0, 0.3, 8, 8, 4), darkMat);
    backpack.position.set(0, 1.4, -0.7);
    backpack.castShadow = true;
    group.add(backpack);

    const tubeGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.8, 8);
    const tube1 = new THREE.Mesh(tubeGeo, goldMat);
    tube1.position.set(0.5, 1.8, -0.5);
    tube1.rotation.z = Math.PI / 4;
    group.add(tube1);

    const tube2 = new THREE.Mesh(tubeGeo, goldMat);
    tube2.position.set(-0.5, 1.8, -0.5);
    tube2.rotation.z = -Math.PI / 4;
    group.add(tube2);

    const armGeo = new THREE.CapsuleGeometry(0.15, 1.0, 8, 8);
    const legGeo = new THREE.CapsuleGeometry(0.2, 1.2, 8, 8);

    const leftArm = new THREE.Mesh(armGeo, bodyMat);
    leftArm.position.set(-1.0, 1.2, 0);
    leftArm.rotation.z = -0.3;
    leftArm.castShadow = true;
    group.add(leftArm);

    const rightArm = new THREE.Mesh(armGeo, bodyMat);
    rightArm.position.set(1.0, 1.2, 0);
    rightArm.rotation.z = 0.3;
    rightArm.castShadow = true;
    group.add(rightArm);

    const leftLeg = new THREE.Mesh(legGeo, bodyMat);
    leftLeg.position.set(-0.3, 0.2, 0);
    leftLeg.castShadow = true;
    group.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeo, bodyMat);
    rightLeg.position.set(0.3, 0.2, 0);
    rightLeg.castShadow = true;
    group.add(rightLeg);

    const light = new THREE.PointLight(0x00d4ff, 2, 5);
    light.position.set(0, 2.6, 0.8);
    group.add(light);

    group.position.set(0, 0, -10);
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
      const radius = 20 + Math.random() * 80;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.5 + 5;
      positions[i * 3 + 2] = radius * Math.cos(phi);

      const colorChoice = Math.random();
      if (colorChoice < 0.4) {
        colors[i * 3] = 0.0; colors[i * 3 + 1] = 0.8; colors[i * 3 + 2] = 1.0;
      } else if (colorChoice < 0.7) {
        colors[i * 3] = 0.6; colors[i * 3 + 1] = 0.3; colors[i * 3 + 2] = 1.0;
      } else {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 0.5; colors[i * 3 + 2] = 0.2;
      }

      sizes[i] = 0.5 + Math.random() * 1.5;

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
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
  }, []);

  useEffect(() => {
    const terrain = new THREE.Mesh(terrainGeometry, terrainMaterial);
    terrain.receiveShadow = true;
    scene.add(terrain);
    terrainRef.current = terrain;

    const astronaut = astronautGeometry.clone(true);
    scene.add(astronaut);
    astronautRef.current = astronaut;

    const particles = new THREE.Points(particleGeometry, particleMaterial);
    particles.frustumCulled = false;
    scene.add(particles);
    particlesRef.current = particles;

    camera.position.set(0, 15, 30);
    camera.lookAt(0, 0, -10);

    const tl = gsap.timeline();
    tl.to(progressRef, { current: 1, duration: 2, ease: 'power2.out' });

    return () => {
      scene.remove(terrain);
      scene.remove(astronaut);
      scene.remove(particles);
      terrainGeometry.dispose();
      terrainMaterial.dispose();
      particleGeometry.dispose();
      particleMaterial.dispose();
      tl.kill();
    };
  }, [terrainGeometry, terrainMaterial, scene, camera, particleGeometry, particleMaterial]);

  useFrame((state, delta) => {
    const elapsed = (performance.now() - startTimeRef.current) / 1000;

    if (terrainMaterial) {
      terrainMaterial.uniforms.uTime.value = elapsed;
    }

    if (terrainRef.current) {
      terrainRef.current.position.z = -elapsed * 2;
    }

    if (astronautRef.current) {
      astronautRef.current.position.y = Math.sin(elapsed * 0.5) * 0.3;
      astronautRef.current.rotation.y = Math.sin(elapsed * 0.2) * 0.1;
      astronautRef.current.position.z = -10 - elapsed * 2;

      const helmet = astronautRef.current.children[1];
      if (helmet) {
        helmet.rotation.y = Math.sin(elapsed * 0.3) * 0.15;
      }
    }

    if (particlesRef.current) {
      const positions = particlesRef.current.geometry.attributes.position.array as Float32Array;
      const velocities = particlesRef.current.geometry.attributes.velocity.array as Float32Array;
      const count = positions.length / 3;

      for (let i = 0; i < count; i++) {
        positions[i * 3] += velocities[i * 3];
        positions[i * 3 + 1] += velocities[i * 3 + 1] + 0.01;
        positions[i * 3 + 2] += velocities[i * 3 + 2];

        if (positions[i * 3 + 1] > 50) {
          positions[i * 3 + 1] = Math.random() * 10;
          positions[i * 3] = (Math.random() - 0.5) * 200;
          positions[i * 3 + 2] = (Math.random() - 0.5) * 200;
        }
      }
      particlesRef.current.geometry.attributes.position.needsUpdate = true;
      particlesRef.current.rotation.y += delta * 0.005;
    }

    camera.position.y = 15 + Math.sin(elapsed * 0.1) * 2;
    camera.position.z = 30 - elapsed * 2;
    camera.lookAt(0, 2, -10 - elapsed * 2);

    progressRef.current = Math.min(1, elapsed / 30);
    setProgress(progressRef.current);
  });

  return (
    <>
      <mesh geometry={terrainGeometry} material={terrainMaterial} receiveShadow />
      <group ref={astronautRef} castShadow />
      <points geometry={particleGeometry} material={particleMaterial} />
    </>
  );
}