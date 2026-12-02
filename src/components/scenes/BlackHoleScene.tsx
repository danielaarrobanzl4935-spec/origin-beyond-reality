'use client';

import { useRef, useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { useStore } from '@/store';

export function BlackHoleScene() {
  const { setProgress, quality } = useStore();
  const { scene, camera, gl } = useThree();
  const blackHoleRef = useRef<THREE.Mesh | null>(null);
  const accretionDiskRef = useRef<THREE.Mesh | null>(null);
  const starfieldRef = useRef<THREE.Mesh | null>(null);
  const particleRef = useRef<THREE.Points | null>(null);
  const progressRef = useRef(0);
  const distortionRef = useRef(0);
  const startTimeRef = useRef(performance.now());

  const blackHoleGeometry = useMemo(() => new THREE.SphereGeometry(1, 64, 64), []);

  const blackHoleMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vWorldPosition;
        void main() {
          vUv = uv;
          vNormal = normalize(normalMatrix * normal);
          vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uProgress;
        uniform vec3 uCameraPosition;
        uniform vec3 uBlackHoleCenter;
        uniform float uEventHorizonRadius;
        uniform float uAccretionDiskRadius;
        uniform float uDistortionStrength;

        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vWorldPosition;

        #define PI 3.14159265359
        #define TAU 6.28318530718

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

        vec3 accretionDisk(vec2 uv, float time) {
          float angle = atan(uv.y, uv.x);
          float radius = length(uv);

          float spiralAngle = angle + time * 0.3 - radius * 8.0;
          float spiral = sin(spiralAngle * 3.0) * 0.5 + 0.5;

          float noiseVal = fbm(uv * 5.0 + vec2(time * 0.1, time * 0.05), 5);
          float bands = sin(radius * 50.0 + time * 2.0 + noiseVal * 3.0) * 0.5 + 0.5;

          float diskMask = smoothstep(0.2, 0.15, radius) * smoothstep(1.0, 1.05, radius);
          float intensity = spiral * bands * diskMask;

          float temp = smoothstep(0.5, 0.2, radius);
          vec3 color = mix(
            vec3(1.0, 0.3, 0.0),
            vec3(1.0, 0.8, 0.2),
            temp
          );
          color = mix(color, vec3(1.0, 1.0, 0.6), smoothstep(0.3, 0.15, radius));

          return color * intensity * 2.0;
        }

        vec3 gravitationalLensing(vec3 rayDir, vec3 bhCenter, float rs, float time) {
          vec3 toBH = bhCenter - rayDir * 100.0;
          float b = length(cross(rayDir, toBH));
          float r = length(toBH);

          if (b < rs * 1.5) {
            float deflection = rs / b * 2.0;
            vec3 bendDir = normalize(cross(cross(rayDir, toBH), rayDir));
            rayDir = normalize(rayDir + bendDir * deflection);
          }

          return rayDir;
        }

        vec3 starfield(vec3 dir, float time) {
          vec2 uv = vec2(
            atan(dir.z, dir.x) / PI,
            asin(dir.y) / (PI * 0.5)
          );

          vec3 color = vec3(0.0);

          for (int i = 0; i < 4; i++) {
            float layer = float(i) * 0.25 + 0.2;
            vec2 starUv = uv * (1.0 + layer * 3.0) + vec2(time * 0.001 * layer, 0.0);
            float stars = 0.0;

            vec2 g = fract(starUv * 200.0);
            vec2 id = floor(starUv * 200.0);
            float starHash = hash(id);
            float size = hash(id + 1.0) * 0.008 + 0.003;
            float brightness = hash(id + 2.0);
            vec2 center = vec2(0.5);
            float dist = length(g - center);
            stars += smoothstep(size, 0.0, dist) * brightness * 0.5;

            vec3 starColor = mix(
              vec3(1.0, 0.8, 0.6),
              vec3(0.6, 0.8, 1.0),
              hash(id + 3.0)
            );
            color += starColor * stars * layer;
          }

          float nebula = fbm(uv * 3.0 + vec2(time * 0.005, 0.0), 4);
          color += vec3(0.02, 0.0, 0.05) * nebula * 0.2;

          return color;
        }

        void main() {
          vec3 viewDir = normalize(vWorldPosition - uCameraPosition);
          float distToCenter = distance(vWorldPosition, uBlackHoleCenter);

          float eventHorizon = uEventHorizonRadius;
          float photonSphere = eventHorizon * 1.5;
          float accretionInner = eventHorizon * 2.5;
          float accretionOuter = uAccretionDiskRadius;

          vec3 color = vec3(0.0);
          float alpha = 0.0;

          if (distToCenter < eventHorizon) {
            color = vec3(0.0);
            alpha = 1.0;
          }
          else if (distToCenter < photonSphere) {
            float t = smoothstep(eventHorizon, photonSphere, distToCenter);
            vec3 lensedDir = gravitationalLensing(viewDir, uBlackHoleCenter, eventHorizon, uTime);
            vec3 stars = starfield(lensedDir, uTime);
            color = stars * (1.0 - t) * 0.3;
            color += vec3(0.02, 0.0, 0.05) * (1.0 - t);
            alpha = 1.0;
          }
          else if (distToCenter < accretionOuter * 1.5) {
            vec3 toCenter = normalize(vWorldPosition - uBlackHoleCenter);
            float diskAngle = abs(dot(toCenter, vec3(0.0, 1.0, 0.0)));

            if (diskAngle < 0.15 && distToCenter > accretionInner && distToCenter < accretionOuter) {
              vec2 diskUv = (vWorldPosition.xz - uBlackHoleCenter.xz) / accretionOuter;
              vec3 diskColor = accretionDisk(diskUv, uTime);
              color = diskColor;
            }

            float lensStrength = smoothstep(accretionOuter * 1.5, photonSphere, distToCenter);
            vec3 lensedDir = gravitationalLensing(viewDir, uBlackHoleCenter, eventHorizon, uTime);
            vec3 stars = starfield(lensedDir, uTime);
            color += stars * lensStrength * 0.5;

            alpha = 1.0;
          }
          else {
            float lensStrength = smoothstep(accretionOuter * 4.0, accretionOuter * 1.5, distToCenter);
            vec3 lensedDir = gravitationalLensing(viewDir, uBlackHoleCenter, eventHorizon, uTime);
            vec3 stars = starfield(lensedDir, uTime);
            color = stars;

            vec2 uv = vec2(
              atan(viewDir.z, viewDir.x) / PI,
              asin(viewDir.y) / (PI * 0.5)
            );
            float nebula = fbm(uv * 3.0 + vec2(uTime * 0.01, 0.0), 4);
            color += vec3(0.05, 0.0, 0.1) * nebula * 0.3;

            alpha = 1.0;
          }

          float vignette = 1.0 - smoothstep(0.7, 1.0, length(vUv - 0.5) * 2.0);
          color *= vignette;

          float pulse = sin(uTime * 0.5) * 0.05 + 0.95;
          color *= pulse;

          gl_FragColor = vec4(color, alpha);

          if (distToCenter < eventHorizon) {
            gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
          }
        }
      `,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uCameraPosition: { value: new THREE.Vector3() },
        uBlackHoleCenter: { value: new THREE.Vector3(0, 0, 0) },
        uEventHorizonRadius: { value: 8 },
        uAccretionDiskRadius: { value: 25 },
        uDistortionStrength: { value: 1.0 },
      },
      side: THREE.DoubleSide,
    });
  }, []);

  const accretionGeometry = useMemo(() => new THREE.RingGeometry(10, 30, 128, 8), []);

  const accretionMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldPosition;
        void main() {
          vUv = uv;
          vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uProgress;

        varying vec2 vUv;
        varying vec3 vWorldPosition;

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
          for (int i = 0; i < 6; i++) {
            if (i >= octaves) break;
            value += amplitude * noise(p * frequency);
            amplitude *= 0.5;
            frequency *= 2.0;
          }
          return value;
        }

        void main() {
          float radius = length(vUv - 0.5) * 2.0;
          float angle = atan(vUv.y - 0.5, vUv.x - 0.5);

          float spiralAngle = angle + uTime * 0.5 - radius * 10.0;
          float spiral = sin(spiralAngle * 4.0) * 0.5 + 0.5;

          float noiseVal = fbm((vUv - 0.5) * 20.0 + vec2(uTime * 0.2, uTime * 0.1), 5);
          float bands = sin(radius * 60.0 + uTime * 3.0 + noiseVal * 5.0) * 0.5 + 0.5;

          float innerGlow = smoothstep(0.3, 0.25, radius);
          float outerGlow = smoothstep(1.0, 1.1, radius);
          float diskMask = innerGlow * outerGlow;

          float intensity = spiral * bands * diskMask;

          float temp = smoothstep(0.6, 0.2, radius);
          vec3 color = mix(
            vec3(1.0, 0.2, 0.0),
            vec3(1.0, 0.7, 0.1),
            temp
          );
          color = mix(color, vec3(1.0, 1.0, 0.5), smoothstep(0.3, 0.1, radius));

          color *= intensity * 3.0 * uProgress;

          float alpha = intensity * 0.8 * uProgress;

          gl_FragColor = vec4(color, alpha);
          if (alpha < 0.01) discard;
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
      },
    });
  }, []);

  const starfieldGeometry = useMemo(() => new THREE.SphereGeometry(1000, 64, 64), []);

  const starfieldMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vWorldPosition;
        varying vec3 vNormal;
        void main() {
          vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uProgress;
        uniform vec3 uCameraPosition;
        uniform vec3 uBlackHoleCenter;
        uniform float uEventHorizonRadius;

        varying vec3 vWorldPosition;
        varying vec3 vNormal;

        #define PI 3.14159265359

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
          for (int i = 0; i < 6; i++) {
            if (i >= octaves) break;
            value += amplitude * noise(p * frequency);
            amplitude *= 0.5;
            frequency *= 2.0;
          }
          return value;
        }

        vec3 gravitationalLensing(vec3 rayDir, vec3 bhCenter, float rs, float time) {
          vec3 toBH = bhCenter - rayDir * 100.0;
          float b = length(cross(rayDir, toBH));
          float r = length(toBH);

          if (b < rs * 3.0) {
            float deflection = rs / max(b, 0.001) * 2.0 * 0.5;
            vec3 bendDir = normalize(cross(cross(rayDir, toBH), rayDir));
            rayDir = normalize(rayDir + bendDir * deflection);
          }

          return rayDir;
        }

        vec3 starfield(vec3 dir, float time) {
          vec2 uv = vec2(
            atan(dir.z, dir.x) / PI,
            asin(dir.y) / (PI * 0.5)
          );

          vec3 color = vec3(0.0);

          for (int i = 0; i < 5; i++) {
            float layer = float(i) * 0.2 + 0.2;
            vec2 starUv = uv * (1.0 + layer * 2.0) + vec2(time * 0.001 * layer, 0.0);
            float stars = 0.0;

            vec2 g = fract(starUv * 150.0);
            vec2 id = floor(starUv * 150.0);
            float size = hash(id + 1.0) * 0.01 + 0.005;
            float brightness = hash(id + 2.0);
            vec2 center = vec2(0.5);
            float dist = length(g - center);
            stars += smoothstep(size, 0.0, dist) * brightness;

            vec3 starColor = mix(
              vec3(1.0, 0.8, 0.6),
              vec3(0.6, 0.8, 1.0),
              hash(id + 3.0)
            );
            color += starColor * stars * layer;
          }

          float nebula = fbm(uv * 2.0 + vec2(time * 0.005, 0.0), 4);
          color += vec3(0.03, 0.0, 0.08) * nebula * 0.3;

          return color;
        }

        void main() {
          vec3 viewDir = normalize(vWorldPosition - uCameraPosition);
          float distToCenter = distance(vWorldPosition, uBlackHoleCenter);

          float lensStrength = smoothstep(uEventHorizonRadius * 5.0, uEventHorizonRadius * 2.0, distToCenter);
          vec3 lensedDir = gravitationalLensing(viewDir, uBlackHoleCenter, uEventHorizonRadius, uTime);
          vec3 stars = starfield(lensedDir, uTime);

          vec3 color = stars * (1.0 - lensStrength * 0.5);

          float vignette = 1.0 - smoothstep(0.8, 1.0, length(vUv - 0.5) * 2.0);
          color *= vignette;

          gl_FragColor = vec4(color, 1.0);
        }
      `,
      side: THREE.BackSide,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uCameraPosition: { value: new THREE.Vector3() },
        uBlackHoleCenter: { value: new THREE.Vector3(0, 0, 0) },
        uEventHorizonRadius: { value: 8 },
      },
    });
  }, []);

  const particleGeometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const count = quality === 'low' ? 2000 : quality === 'medium' ? 5000 : 10000;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const velocities = new Float32Array(count * 3);
    const orbits = new Float32Array(count * 2);

    for (let i = 0; i < count; i++) {
      const radius = 12 + Math.random() * 20;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI * 0.5;

      positions[i * 3] = radius * Math.cos(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi);
      positions[i * 3 + 2] = radius * Math.cos(phi) * Math.sin(theta);

      const colorChoice = Math.random();
      if (colorChoice < 0.4) {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 0.7; colors[i * 3 + 2] = 0.2;
      } else if (colorChoice < 0.7) {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 0.9; colors[i * 3 + 2] = 0.5;
      } else {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 1.0; colors[i * 3 + 2] = 1.0;
      }

      sizes[i] = 0.2 + Math.random() * 0.5;

      const orbitSpeed = (0.5 + Math.random() * 0.5) / radius;
      orbits[i * 2] = orbitSpeed;
      orbits[i * 2 + 1] = theta;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('velocity', new THREE.BufferAttribute(velocities, 3));
    geo.setAttribute('orbit', new THREE.BufferAttribute(orbits, 2));

    return geo;
  }, [quality]);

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
    const blackHole = new THREE.Mesh(blackHoleGeometry, blackHoleMaterial);
    blackHole.scale.setScalar(8);
    scene.add(blackHole);
    blackHoleRef.current = blackHole;

    const accretionDisk = new THREE.Mesh(accretionGeometry, accretionMaterial);
    accretionDisk.rotation.x = -Math.PI / 2;
    scene.add(accretionDisk);
    accretionDiskRef.current = accretionDisk;

    const starfield = new THREE.Mesh(starfieldGeometry, starfieldMaterial);
    scene.add(starfield);
    starfieldRef.current = starfield;

    const particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);
    particleRef.current = particles;

    camera.position.set(0, 10, 80);
    camera.lookAt(0, 0, 0);

    gsap.to(progressRef, { current: 1, duration: 4, ease: 'power2.out' });

    return () => {
      scene.remove(blackHole);
      scene.remove(accretionDisk);
      scene.remove(starfield);
      scene.remove(particles);
      blackHoleGeometry.dispose();
      blackHoleMaterial.dispose();
      accretionGeometry.dispose();
      accretionMaterial.dispose();
      starfieldGeometry.dispose();
      starfieldMaterial.dispose();
      particleGeometry.dispose();
      particleMaterial.dispose();
    };
  }, [blackHoleGeometry, blackHoleMaterial, accretionGeometry, accretionMaterial, starfieldGeometry, starfieldMaterial, particleGeometry, particleMaterial, scene, camera]);

  useFrame((state, delta) => {
    const elapsed = (performance.now() - startTimeRef.current) / 1000;
    const progress = Math.min(1, elapsed / 40);

    distortionRef.current = THREE.MathUtils.lerp(distortionRef.current, progress * 2, delta * 2);

    if (blackHoleMaterial) {
      blackHoleMaterial.uniforms.uTime.value = elapsed;
      blackHoleMaterial.uniforms.uProgress.value = progress;
      blackHoleMaterial.uniforms.uCameraPosition.value.copy(camera.position);
      blackHoleMaterial.uniforms.uDistortionStrength.value = distortionRef.current;
    }

    if (blackHoleRef.current) {
      blackHoleRef.current.rotation.y += delta * 0.02;
      const scale = 8 * (1 + Math.sin(elapsed * 0.5) * 0.05);
      blackHoleRef.current.scale.setScalar(scale);
    }

    if (accretionMaterial) {
      accretionMaterial.uniforms.uTime.value = elapsed;
      accretionMaterial.uniforms.uProgress.value = progress;
    }

    if (accretionDiskRef.current) {
      accretionDiskRef.current.rotation.z += delta * 0.1;
    }

    if (starfieldMaterial) {
      starfieldMaterial.uniforms.uTime.value = elapsed;
      starfieldMaterial.uniforms.uProgress.value = progress;
      starfieldMaterial.uniforms.uCameraPosition.value.copy(camera.position);
    }

    if (particleRef.current) {
      const positions = particleRef.current.geometry.attributes.position.array as Float32Array;
      const orbits = particleRef.current.geometry.attributes.orbit.array as Float32Array;
      const count = positions.length / 3;

      for (let i = 0; i < count; i++) {
        const speed = orbits[i * 2];
        let angle = orbits[i * 2 + 1] + speed * delta * 60 * (1 + progress * 5);
        orbits[i * 2 + 1] = angle;

        const radius = Math.sqrt(positions[i * 3] ** 2 + positions[i * 3 + 2] ** 2);
        const newRadius = THREE.MathUtils.lerp(radius, 8 * (1 + progress * 0.5), delta * 0.5 * (1 + progress * 3));

        positions[i * 3] = newRadius * Math.cos(angle);
        positions[i * 3 + 2] = newRadius * Math.sin(angle);
        positions[i * 3 + 1] *= 0.999;
      }
      particleRef.current.geometry.attributes.position.needsUpdate = true;
      particleRef.current.geometry.attributes.orbit.needsUpdate = true;
    }

    const distance = 80 * (1 - progress * 0.7);
    camera.position.set(0, 10 * (1 - progress * 0.5), distance);
    camera.lookAt(0, 0, 0);

    gl.setClearColor(0x000000, 1);

    setProgress(progress);
  });

  return (
    <>
      <mesh geometry={blackHoleGeometry} material={blackHoleMaterial} />
      <mesh geometry={accretionGeometry} material={accretionMaterial} />
      <mesh geometry={starfieldGeometry} material={starfieldMaterial} />
      <points geometry={particleGeometry} material={particleMaterial} />
    </>
  );
}