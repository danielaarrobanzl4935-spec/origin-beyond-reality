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

export function PortalScene() {
  const { currentChapter, setProgress, setChapter } = useStore();
  const { scene, camera, gl } = useThree();
  const portalRef = useRef<THREE.Group | null>(null);
  const landscapeRef = useRef<THREE.Group | null>(null);
  const particlesRef = useRef<THREE.Points | null>(null);
  const progressRef = useRef(0);
  const enteredRef = useRef(false);
  const startTimeRef = useRef(performance.now());

  const landscapeGeometry = useMemo(() => {
    const group = new THREE.Group();

    const groundGeo = new THREE.PlaneGeometry(500, 500, 64, 64);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x050510,
      roughness: 0.9,
      metalness: 0.1,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    group.add(ground);

    for (let i = 0; i < 50; i++) {
      const rockGeo = new THREE.DodecahedronGeometry(1 + Math.random() * 3, 1);
      const rockMat = new THREE.MeshStandardMaterial({
        color: 0x1a1a2e,
        roughness: 0.8,
        metalness: 0.2,
      });
      const rock = new THREE.Mesh(rockGeo, rockMat);
      const angle = Math.random() * Math.PI * 2;
      const dist = 30 + Math.random() * 200;
      rock.position.set(
        Math.cos(angle) * dist,
        0,
        Math.sin(angle) * dist
      );
      rock.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      );
      rock.scale.setScalar(0.5 + Math.random() * 1.5);
      rock.castShadow = true;
      rock.receiveShadow = true;
      group.add(rock);
    }

    for (let i = 0; i < 20; i++) {
      const spireGeo = new THREE.ConeGeometry(2, 15 + Math.random() * 10, 6);
      const spireMat = new THREE.MeshStandardMaterial({
        color: 0x221133,
        roughness: 0.7,
        metalness: 0.3,
        emissive: 0x110022,
        emissiveIntensity: 0.2,
      });
      const spire = new THREE.Mesh(spireGeo, spireMat);
      const angle = Math.random() * Math.PI * 2;
      const dist = 50 + Math.random() * 150;
      spire.position.set(
        Math.cos(angle) * dist,
        0,
        Math.sin(angle) * dist
      );
      spire.castShadow = true;
      group.add(spire);
    }

    return group;
  }, []);

  const portalGeometry = useMemo(() => {
    const group = new THREE.Group();

    const ringGeo = new THREE.TorusGeometry(15, 2, 32, 128);
    const ringMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0.9,
      roughness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0,
      emissive: 0x334466,
      emissiveIntensity: 0.5,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    group.add(ring);

    const innerGeo = new THREE.RingGeometry(1, 13, 128);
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
        uniform float uProgress;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying vec2 vUv;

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

        float fbm(vec2 p) {
          float value = 0.0;
          float amplitude = 0.5;
          float frequency = 1.0;
          for (int i = 0; i < 6; i++) {
            value += amplitude * noise(p * frequency);
            amplitude *= 0.5;
            frequency *= 2.0;
          }
          return value;
        }

        void main() {
          vec2 centered = vUv - 0.5;
          float dist = length(centered) * 2.0;
          float angle = atan(centered.y, centered.x);

          float swirl = sin(uTime * 1.0 + dist * 8.0 - angle * 5.0) * 0.5 + 0.5;
          float noiseVal = fbm(centered * 5.0 + vec2(uTime * 0.1, uTime * 0.05));
          float pattern = sin(dist * 20.0 + uTime * 2.0 + noiseVal * 3.0) * 0.5 + 0.5;

          float ringMask = smoothstep(0.08, 0.0, dist) * smoothstep(1.0, 0.95, dist);

          float intensity = swirl * pattern * ringMask * uProgress;

          vec3 color = mix(uColorA, uColorB, smoothstep(0.3, 0.8, dist));
          color = mix(color, vec3(1.0), swirl * 0.5);

          float pulse = sin(uTime * 3.0) * 0.1 + 0.9;
          color *= pulse;

          float alpha = intensity * 0.8;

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
        uColorA: { value: new THREE.Color(0x0088ff) },
        uColorB: { value: new THREE.Color(0xff00aa) },
      },
    });
    const inner = new THREE.Mesh(innerGeo, innerMat);
    inner.rotation.x = -Math.PI / 2;
    group.add(inner);

    const particleGeo = new THREE.BufferGeometry();
    const count = 500;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const angles = new Float32Array(count);
    const distances = new Float32Array(count);
    const speeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const r = Math.random() * 13;
      const a = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 4;
      positions[i * 3 + 2] = Math.sin(a) * r;
      sizes[i] = 0.1 + Math.random() * 0.4;
      angles[i] = a;
      distances[i] = r;
      speeds[i] = 0.5 + Math.random() * 1.5;
    }

    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    particleGeo.setAttribute('aAngle', new THREE.BufferAttribute(angles, 1));
    particleGeo.setAttribute('aDistance', new THREE.BufferAttribute(distances, 1));
    particleGeo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

    const particleMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    group.add(particles);

    const glowGeo = new THREE.SphereGeometry(18, 32, 32);
    const glowMat = new THREE.ShaderMaterial({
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
          float fresnel = pow(1.0 - abs(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0))), 2.0);
          float alpha = fresnel * uProgress * 0.3;
          vec3 color = mix(vec3(0.0, 0.5, 1.0), vec3(1.0, 0.0, 0.7), sin(uTime * 0.5) * 0.5 + 0.5);
          gl_FragColor = vec4(color, alpha);
        }
      `,
      transparent: true,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
      },
    });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    group.add(glow);

    group.userData = { inner, innerMat, particles, particleGeo, glow, glowMat };
    group.position.set(0, 10, -50);

    return group;
  }, []);

  const particleGeometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const count = 3000;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const velocities = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const radius = 20 + Math.random() * 200;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.3;
      positions[i * 3 + 2] = radius * Math.cos(phi);

      const colorChoice = Math.random();
      if (colorChoice < 0.33) {
        colors[i * 3] = 0.0; colors[i * 3 + 1] = 0.5; colors[i * 3 + 2] = 1.0;
      } else if (colorChoice < 0.66) {
        colors[i * 3] = 0.5; colors[i * 3 + 1] = 0.0; colors[i * 3 + 2] = 1.0;
      } else {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 0.0; colors[i * 3 + 2] = 0.5;
      }

      sizes[i] = 0.2 + Math.random() * 0.8;

      velocities[i * 3] = (Math.random() - 0.5) * 0.01;
      velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.01;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.01;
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
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
  }, []);

  useEffect(() => {
    const landscape = landscapeGeometry.clone(true);
    scene.add(landscape);
    landscapeRef.current = landscape;

    const portal = portalGeometry.clone(true);
    scene.add(portal);
    portalRef.current = portal;

    const particles = new THREE.Points(particleGeometry, particleMaterial);
    particles.frustumCulled = false;
    scene.add(particles);
    particlesRef.current = particles;

    camera.position.set(0, 15, 40);
    camera.lookAt(0, 10, -50);

    gsap.to(progressRef, { current: 1, duration: 3, ease: 'power2.out' });

    return () => {
      scene.remove(landscape);
      scene.remove(portal);
      scene.remove(particles);
      particleGeometry.dispose();
      particleMaterial.dispose();
    };
  }, [landscapeGeometry, portalGeometry, particleGeometry, particleMaterial, scene, camera]);

  useFrame((state, delta) => {
    const elapsed = (performance.now() - startTimeRef.current) / 1000;
    const progress = Math.min(1, elapsed / 40);

    if (portalRef.current) {
      const { inner, innerMat, particles: portalParticles, particleGeo, glow, glowMat } = portalRef.current.userData;

      portalRef.current.position.z = -50 + progress * 70;
      portalRef.current.scale.setScalar(1 + progress * 20);

      if (innerMat) {
        innerMat.uniforms.uTime.value = elapsed;
        innerMat.uniforms.uProgress.value = Math.min(1, progress * 2);
      }

      if (portalParticles && particleGeo) {
        const positions = particleGeo.attributes.position.array as Float32Array;
        const angles = particleGeo.attributes.aAngle.array as Float32Array;
        const distances = particleGeo.attributes.aDistance.array as Float32Array;
        const speeds = particleGeo.attributes.aSpeed.array as Float32Array;
        const count = positions.length / 3;

        for (let i = 0; i < count; i++) {
          angles[i] += delta * speeds[i] * (1 + progress * 5);
          const r = distances[i] * (1 + progress * 5);
          positions[i * 3] = Math.cos(angles[i]) * r;
          positions[i * 3 + 2] = Math.sin(angles[i]) * r;
          positions[i * 3 + 1] = Math.sin(elapsed * speeds[i] * 2 + i) * 2;
        }
        particleGeo.attributes.position.needsUpdate = true;
        particleGeo.attributes.aAngle.needsUpdate = true;
      }

      if (glowMat) {
        glowMat.uniforms.uTime.value = elapsed;
        glowMat.uniforms.uProgress.value = Math.min(1, progress * 2);
      }

      if (progress > 0.7 && !enteredRef.current) {
        enteredRef.current = true;
        gsap.to({}, {
          duration: 2,
          onComplete: () => {
            if (currentChapter === 'portal') {
              setChapter('complete');
            }
          }
        });
      }
    }

    if (particlesRef.current) {
      const positions = particlesRef.current.geometry.attributes.position.array as Float32Array;
      const velocities = particlesRef.current.geometry.attributes.velocity.array as Float32Array;
      const count = positions.length / 3;

      for (let i = 0; i < count; i++) {
        positions[i * 3] += velocities[i * 3];
        positions[i * 3 + 1] += velocities[i * 3 + 1];
        positions[i * 3 + 2] += velocities[i * 3 + 2];

        if (portalRef.current) {
          const portalZ = portalRef.current.position.z;
          const distToPortal = Math.sqrt(
            positions[i * 3] ** 2 +
            (positions[i * 3 + 1] - 10) ** 2 +
            (positions[i * 3 + 2] - portalZ) ** 2
          );

          if (distToPortal < 20 * (1 + progress * 20) && progress > 0.5) {
            const force = (20 * (1 + progress * 20) - distToPortal) / (20 * (1 + progress * 20));
            const dirX = -positions[i * 3] / distToPortal;
            const dirY = (10 - positions[i * 3 + 1]) / distToPortal;
            const dirZ = (portalZ - positions[i * 3 + 2]) / distToPortal;

            velocities[i * 3] += dirX * force * 0.1;
            velocities[i * 3 + 1] += dirY * force * 0.1;
            velocities[i * 3 + 2] += dirZ * force * 0.1;
          }
        }
      }
      particlesRef.current.geometry.attributes.position.needsUpdate = true;
      particlesRef.current.geometry.attributes.velocity.needsUpdate = true;
    }

    if (progress < 0.7) {
      camera.position.z = 40 - progress * 90;
      camera.lookAt(0, 10, -50 + progress * 70);
    } else {
      const enterProgress = (progress - 0.7) / 0.3;
      camera.position.z = THREE.MathUtils.lerp(-50, -200, enterProgress);
      camera.position.y = THREE.MathUtils.lerp(15, 0, enterProgress);
      (camera as THREE.PerspectiveCamera).fov = THREE.MathUtils.lerp(60, 120, enterProgress);
      camera.updateProjectionMatrix();
      camera.lookAt(0, 0, -300);
    }

    gl.setClearColor(0x000000, 1);

    setProgress(progress);
  });

  return (
    <>
      <group ref={landscapeRef} />
      <group ref={portalRef} />
      <points geometry={particleGeometry} material={particleMaterial} />
    </>
  );
}