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

export function UniverseScene() {
  const { setProgress } = useStore();
  const { scene, camera, gl } = useThree();
  const nebulaRef = useRef<THREE.Mesh | null>(null);
  const starsRef = useRef<THREE.Points | null>(null);
  const planetsRef = useRef<THREE.Group | null>(null);
  const dustRef = useRef<THREE.Points | null>(null);
  const progressRef = useRef(0);
  const startTimeRef = useRef(performance.now());

  const nebulaGeometry = useMemo(() => new THREE.SphereGeometry(500, 64, 64), []);

  const nebulaMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vWorldPosition;
        varying vec2 vUv;
        varying vec3 vNormal;
        void main() {
          vUv = uv;
          vNormal = normalize(normalMatrix * normal);
          vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform vec3 uColorC;
        uniform vec3 uColorD;
        uniform float uDensity;
        uniform float uSpeed;
        varying vec3 vWorldPosition;
        varying vec2 vUv;
        varying vec3 vNormal;

        #define PI 3.14159265359

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float noise(vec3 p) {
          vec3 i = floor(p);
          vec3 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(
              mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
            mix(
              mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
        }

        float fbm(vec3 p, int octaves) {
          float value = 0.0;
          float amplitude = 0.5;
          float frequency = 1.0;
          for (int i = 0; i < 6; i++) {
            if (i >= octaves) break;
            value += amplitude * noise(p * frequency);
            amplitude *= 0.5;
            frequency *= 2.0;
          }
          return value;
        }

        float ridgeNoise(vec3 p, int octaves) {
          float value = 0.0;
          float amplitude = 0.5;
          float frequency = 1.0;
          for (int i = 0; i < 6; i++) {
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
          vec3 pos = vWorldPosition * 0.002;
          float time = uTime * uSpeed;

          float n1 = fbm(pos + vec3(time, 0.0, 0.0), 5);
          float n2 = fbm(pos * 2.0 - vec3(0.0, time * 0.5, 0.0), 4);
          float n3 = ridgeNoise(pos * 0.5 + vec3(0.0, 0.0, time * 0.3), 4);

          float density = (n1 + n2 * 0.5 + n3 * 0.3) * uDensity;

          float shells = sin(length(vWorldPosition) * 0.001 - time * 0.5) * 0.5 + 0.5;
          density *= shells;

          float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vWorldPosition))), 3.0);
          density += fresnel * 0.3;

          vec3 color = mix(uColorA, uColorB, smoothstep(0.2, 0.6, density));
          color = mix(color, uColorC, smoothstep(0.6, 0.8, density));
          color = mix(color, uColorD, smoothstep(0.8, 1.0, density));

          float pulse = sin(time * 0.5 + length(vWorldPosition) * 0.002) * 0.1 + 0.9;
          color *= pulse;

          float alpha = density * 0.4;

          gl_FragColor = vec4(color, alpha);
          if (alpha < 0.01) discard;
        }
      `,
      transparent: true,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: 0.5 },
        uDensity: { value: 1.0 },
        uColorA: { value: new THREE.Color(0x050015) },
        uColorB: { value: new THREE.Color(0x330066) },
        uColorC: { value: new THREE.Color(0x6600aa) },
        uColorD: { value: new THREE.Color(0xff3366) },
      },
    });
  }, []);

  const starGeometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const count = 20000;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const twinkles = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const radius = 600 + Math.random() * 1000;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      const temp = Math.random();
      if (temp < 0.35) {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 0.95; colors[i * 3 + 2] = 0.8;
      } else if (temp < 0.6) {
        colors[i * 3] = 0.7; colors[i * 3 + 1] = 0.85; colors[i * 3 + 2] = 1.0;
      } else if (temp < 0.85) {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 0.5; colors[i * 3 + 2] = 0.3;
      } else {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 1.0; colors[i * 3 + 2] = 1.0;
      }

      sizes[i] = 0.5 + Math.random() * 3;
      twinkles[i] = Math.random() * Math.PI * 2;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aTwinkle', new THREE.BufferAttribute(twinkles, 1));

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

  const dustGeometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const count = 15000;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const opacities = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const radius = 100 + Math.random() * 500;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      sizes[i] = 0.2 + Math.random() * 1;
      opacities[i] = 0.05 + Math.random() * 0.15;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aOpacity', new THREE.BufferAttribute(opacities, 1));

    return geo;
  }, []);

  const dustMaterial = useMemo(() => {
    return new THREE.PointsMaterial({
      color: 0xffaa44,
      size: 1,
      transparent: true,
      opacity: 0.1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
  }, []);

  const planetGeometry = useMemo(() => {
    const group = new THREE.Group();

    const planets = [
      { name: 'Asteria', radius: 12, distance: 180, color: 0x6699ff, emissive: 0x112244, moons: 2, info: 'Planeta oceânico com luas gêmeas' },
      { name: 'Pyros', radius: 8, distance: 300, color: 0xff4422, emissive: 0x441100, moons: 0, info: 'Mundo vulcânico em erupção constante' },
      { name: 'Verdantis', radius: 15, distance: 450, color: 0x22aa44, emissive: 0x002200, moons: 3, info: 'Jardim estelar com três luas' },
      { name: 'Novastris', radius: 20, distance: 650, color: 0xffdd22, emissive: 0x443300, moons: 1, info: 'Gigante gasoso com anéis de ouro' },
      { name: 'Umbra', radius: 6, distance: 850, color: 0x221133, emissive: 0x110022, moons: 0, info: 'Planeta errante nas sombras' },
    ];

    planets.forEach((data, i) => {
      const planetGroup = new THREE.Group();

      const planetGeo = new THREE.SphereGeometry(data.radius, 48, 48);
      const planetMat = new THREE.MeshStandardMaterial({
        color: data.color,
        emissive: data.emissive,
        emissiveIntensity: 0.3,
        roughness: 0.6,
        metalness: 0.1,
      });
      const planet = new THREE.Mesh(planetGeo, planetMat);
      planet.castShadow = true;
      planet.receiveShadow = true;
      planet.userData = { ...data, isPlanet: true };
      planetGroup.add(planet);

      if (data.name === 'Novastris') {
        const ringGeo = new THREE.RingGeometry(data.radius * 1.4, data.radius * 2.2, 64);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0xffcc44,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.3,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2 + 0.2;
        planetGroup.add(ring);
      }

      for (let m = 0; m < data.moons; m++) {
        const moonGeo = new THREE.SphereGeometry(data.radius * 0.25, 16, 16);
        const moonMat = new THREE.MeshStandardMaterial({ color: 0xaaaaaa, roughness: 0.9 });
        const moon = new THREE.Mesh(moonGeo, moonMat);
        const moonDist = data.radius * (2.5 + m * 1.5);
        moon.position.set(
          Math.cos(m * Math.PI * 2 / data.moons) * moonDist,
          0,
          Math.sin(m * Math.PI * 2 / data.moons) * moonDist
        );
        moon.userData = { isMoon: true, parentPlanet: data.name };
        planetGroup.add(moon);
      }

      planetGroup.position.x = data.distance;
      planetGroup.userData = {
        distance: data.distance,
        speed: 0.0002 + i * 0.0001,
        angle: Math.random() * Math.PI * 2,
        name: data.name,
      };
      group.add(planetGroup);
    });

    return group;
  }, []);

  useEffect(() => {
    const nebula = new THREE.Mesh(nebulaGeometry, nebulaMaterial);
    scene.add(nebula);
    nebulaRef.current = nebula;

    const stars = new THREE.Points(starGeometry, starMaterial);
    stars.frustumCulled = false;
    scene.add(stars);
    starsRef.current = stars;

    const dust = new THREE.Points(dustGeometry, dustMaterial);
    scene.add(dust);
    dustRef.current = dust;

    const planets = planetGeometry.clone(true);
    scene.add(planets);
    planetsRef.current = planets;

    camera.position.set(0, 50, 200);
    camera.lookAt(0, 0, 0);

    gsap.to(progressRef, { current: 1, duration: 3, ease: 'power2.out' });

    return () => {
      scene.remove(nebula);
      scene.remove(stars);
      scene.remove(dust);
      scene.remove(planets);
      nebulaGeometry.dispose();
      nebulaMaterial.dispose();
      starGeometry.dispose();
      starMaterial.dispose();
      dustGeometry.dispose();
      dustMaterial.dispose();
    };
  }, [nebulaGeometry, nebulaMaterial, starGeometry, starMaterial, dustGeometry, dustMaterial, scene, camera, planetGeometry]);

  useFrame((state, delta) => {
    const elapsed = (performance.now() - startTimeRef.current) / 1000;
    const progress = Math.min(1, elapsed / 50);

    if (nebulaMaterial) {
      nebulaMaterial.uniforms.uTime.value = elapsed;
      nebulaRef.current!.rotation.y += delta * 0.0001;
      nebulaRef.current!.rotation.x += delta * 0.00005;
    }

    if (starsRef.current) {
      starsRef.current.rotation.y += delta * 0.00005;
    }

    if (dustRef.current) {
      dustRef.current.rotation.y -= delta * 0.00008;
      dustRef.current.rotation.x += delta * 0.00003;
    }

    if (planetsRef.current) {
      planetsRef.current.children.forEach((planetGroup: any) => {
        const { distance, speed, angle } = planetGroup.userData;
        planetGroup.userData.angle += speed * delta * 60;
        planetGroup.position.x = Math.cos(planetGroup.userData.angle) * distance;
        planetGroup.position.z = Math.sin(planetGroup.userData.angle) * distance;
        planetGroup.rotation.y += delta * 0.005;

        planetGroup.children.forEach((child: any) => {
          if (child.userData.isMoon) {
            const moonAngle = elapsed * (0.5 + Math.random() * 0.5) + child.userData.parentPlanet.length;
            const planetMesh = planetGroup.children[0] as THREE.Mesh;
            const planetGeometry = planetMesh.geometry as THREE.SphereGeometry;
            const planetRadius = planetGeometry.parameters?.radius || 10;
            child.position.x = Math.cos(moonAngle) * planetRadius * 3;
            child.position.z = Math.sin(moonAngle) * planetRadius * 3;
          }
        });
      });
    }

    camera.position.z = 200 - progress * 100;
    camera.position.y = 50 + Math.sin(elapsed * 0.05) * 10;
    camera.lookAt(0, 0, -progress * 200);

    setProgress(progress);
  });

  return (
    <>
      <mesh geometry={nebulaGeometry} material={nebulaMaterial} />
      <points geometry={starGeometry} material={starMaterial} />
      <points geometry={dustGeometry} material={dustMaterial} />
      <group ref={planetsRef} />
    </>
  );
}