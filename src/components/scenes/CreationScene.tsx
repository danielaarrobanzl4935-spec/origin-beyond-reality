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

export function CreationScene() {
  const { setProgress } = useStore();
  const { scene, camera } = useThree();
  const particlesRef = useRef<THREE.Points | null>(null);
  const symbolRef = useRef<THREE.Group | null>(null);
  const phaseRef = useRef(0);
  const startTimeRef = useRef(performance.now());

  const particleGeometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const count = 15000;
    const positions = new Float32Array(count * 3);
    const targetPositions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 4);
    const sizes = new Float32Array(count);
    const indices = new Float32Array(count);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const radius = 100 + Math.random() * 50;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      const colorChoice = Math.random();
      if (colorChoice < 0.25) {
        colors[i * 4] = 0.0; colors[i * 4 + 1] = 0.8; colors[i * 4 + 2] = 1.0; colors[i * 4 + 3] = 1.0;
      } else if (colorChoice < 0.5) {
        colors[i * 4] = 0.6; colors[i * 4 + 1] = 0.2; colors[i * 4 + 2] = 1.0; colors[i * 4 + 3] = 1.0;
      } else if (colorChoice < 0.75) {
        colors[i * 4] = 1.0; colors[i * 4 + 1] = 0.5; colors[i * 4 + 2] = 0.2; colors[i * 4 + 3] = 1.0;
      } else {
        colors[i * 4] = 1.0; colors[i * 4 + 1] = 1.0; colors[i * 4 + 2] = 1.0; colors[i * 4 + 3] = 1.0;
      }

      sizes[i] = 0.8 + Math.random() * 1.2;
      indices[i] = i;
      phases[i] = Math.random();
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aTargetPosition', new THREE.BufferAttribute(targetPositions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 4));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aIndex', new THREE.BufferAttribute(indices, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    return geo;
  }, []);

  const particleMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: `
        uniform float uTime;
        uniform float uProgress;
        uniform float uPhase;
        uniform float uPixelRatio;

        attribute vec3 aTargetPosition;
        attribute vec4 aColor;
        attribute float aSize;
        attribute float aIndex;
        attribute float aPhase;

        varying vec4 vColor;
        varying float vSize;
        varying float vAlpha;
        varying float vFormation;

        vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec4 permute(vec4 x) { return mod289((x * 34.0 + 1.0) * x); }
        vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

        float snoise(vec3 v) {
          const vec2 C = vec2(1.0/6.0, 1.0/3.0);
          const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
          vec3 i = floor(v + dot(v, C.yyy));
          vec3 x0 = v - i + dot(i, C.xxx);
          vec3 g = step(x0.yzx, x0.xyz);
          vec3 l = 1.0 - g;
          vec3 i1 = min(g.xyz, l.zxy);
          vec3 i2 = max(g.xyz, l.zxy);
          vec3 x1 = x0 - i1 + C.xxx;
          vec3 x2 = x0 - i2 + C.yyy;
          vec3 x3 = x0 - D.yyy;
          i = mod289(i);
          vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
          float n_ = 1.0/7.0;
          vec3 ns = n_ * D.wyz - D.xzx;
          vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
          vec4 x_ = floor(j * ns.z);
          vec4 y_ = floor(j - 7.0 * x_);
          vec4 x = x_ * ns.x + ns.yyyy;
          vec4 y = y_ * ns.x + ns.yyyy;
          vec4 h = 1.0 - abs(x) - abs(y);
          vec4 b0 = vec4(x.xy, y.xy);
          vec4 b1 = vec4(x.zw, y.zw);
          vec4 s0 = floor(b0)*2.0 + 1.0;
          vec4 s1 = floor(b1)*2.0 + 1.0;
          vec4 sh = -step(h, vec4(0.0));
          vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
          vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
          vec3 p0 = vec3(a0.xy, h.x);
          vec3 p1 = vec3(a0.zw, h.y);
          vec3 p2 = vec3(a1.xy, h.z);
          vec3 p3 = vec3(a1.zw, h.w);
          vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
          p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
          vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
          m = m * m;
          return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
        }

        vec3 snoiseVec3(vec3 x) {
          return vec3(snoise(x), snoise(x + 17.0), snoise(x + 43.0));
        }

        void main() {
          vColor = aColor;
          vSize = aSize;

          vec3 pos = position;
          vec3 target = aTargetPosition;

          float phaseProgress = smoothstep(0.0, 1.0, uProgress - aPhase * 0.1);
          float phaseMorph = smoothstep(0.0, 1.0, uPhase - aPhase * 0.2);
          float morph = max(phaseProgress, phaseMorph);

          vFormation = morph;

          vec3 noise = snoiseVec3(pos * 0.2 + uTime * 0.1) * 10.0 * (1.0 - morph);

          pos = mix(pos, target, morph);
          pos += noise * (1.0 - morph);

          float pulse = sin(uTime * 2.0 + aIndex * 0.1) * 0.1;
          vSize *= (1.0 + pulse) * (0.5 + 0.5 * morph);

          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = vSize * uPixelRatio * (200.0 / -mvPosition.z);
          gl_PointSize = max(1.0, gl_PointSize);
          gl_Position = projectionMatrix * mvPosition;

          vAlpha = aColor.a * (0.3 + 0.7 * morph);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform vec3 uColorC;
        uniform float uIntensity;

        varying vec4 vColor;
        varying float vSize;
        varying float vAlpha;
        varying float vFormation;

        float circle(vec2 uv, float radius, float feather) {
          float dist = length(uv - 0.5);
          return smoothstep(radius, radius - feather, dist);
        }

        void main() {
          vec2 uv = gl_PointCoord;
          float alpha = circle(uv, 0.45, 0.15);

          vec3 baseColor = mix(uColorA, uColorB, vColor.g);
          baseColor = mix(baseColor, uColorC, vColor.b);

          float pulse = sin(uTime * 2.0) * 0.1 + 0.9;
          baseColor *= pulse * uIntensity;

          float edgeGlow = smoothstep(0.3, 0.45, length(uv - 0.5));
          baseColor += vec3(1.0, 0.9, 0.5) * edgeGlow * 0.5 * vAlpha;

          float formationGlow = vFormation * 0.5;
          baseColor += vec3(0.0, 0.5, 1.0) * formationGlow;

          gl_FragColor = vec4(baseColor, alpha * vAlpha);

          if (gl_FragColor.a < 0.01) discard;
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uPhase: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uColorA: { value: new THREE.Color(0x00ccff) },
        uColorB: { value: new THREE.Color(0x9933ff) },
        uColorC: { value: new THREE.Color(0xff6633) },
        uIntensity: { value: 1.5 },
      },
    });
  }, []);

  const symbolGeometry = useMemo(() => {
    const group = new THREE.Group();

    const ringGeo = new THREE.TorusGeometry(8, 0.8, 16, 64);
    const ringMat = new THREE.MeshPhysicalMaterial({
      color: 0x00ffff,
      metalness: 0.8,
      roughness: 0.1,
      clearcoat: 1,
      clearcoatRoughness: 0,
      emissive: 0x004488,
      emissiveIntensity: 0.5,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);

    const innerRingGeo = new THREE.TorusGeometry(5, 0.4, 16, 64);
    const innerRingMat = new THREE.MeshPhysicalMaterial({
      color: 0xff6600,
      metalness: 0.9,
      roughness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0,
      emissive: 0x882200,
      emissiveIntensity: 0.8,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.x = Math.PI / 2;
    innerRing.rotation.z = Math.PI / 4;
    group.add(innerRing);

    const coreGeo = new THREE.SphereGeometry(3, 32, 32);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0,
      roughness: 0,
      transmission: 0.9,
      thickness: 2,
      clearcoat: 1,
      clearcoatRoughness: 0,
      ior: 1.5,
      emissive: 0x224488,
      emissiveIntensity: 1,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    group.add(core);

    for (let i = 0; i < 6; i++) {
      const spokeGeo = new THREE.CylinderGeometry(0.15, 0.15, 10, 8);
      const spokeMat = new THREE.MeshPhysicalMaterial({
        color: 0x88aaff,
        metalness: 0.7,
        roughness: 0.2,
        emissive: 0x002266,
        emissiveIntensity: 0.5,
      });
      const spoke = new THREE.Mesh(spokeGeo, spokeMat);
      spoke.rotation.z = Math.PI / 2;
      spoke.rotation.y = (i / 6) * Math.PI * 2;
      group.add(spoke);
    }

    const particlesGeo = new THREE.BufferGeometry();
    const count = 1000;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const angles = new Float32Array(count);
    const distances = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const r = 3 + Math.random() * 10;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);

      sizes[i] = 0.1 + Math.random() * 0.3;
      angles[i] = theta;
      distances[i] = r;
    }

    particlesGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particlesGeo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    particlesGeo.setAttribute('aAngle', new THREE.BufferAttribute(angles, 1));
    particlesGeo.setAttribute('aDistance', new THREE.BufferAttribute(distances, 1));

    const particlesMat = new THREE.PointsMaterial({
      color: 0x00ffff,
      size: 1,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const particles = new THREE.Points(particlesGeo, particlesMat);
    group.add(particles);

    group.userData = { particles, particlesGeo };
    group.scale.setScalar(0.01);
    group.visible = false;

    return group;
  }, []);

  useEffect(() => {
    const particles = new THREE.Points(particleGeometry, particleMaterial);
    particles.frustumCulled = false;
    scene.add(particles);
    particlesRef.current = particles;

    const symbol = symbolGeometry.clone(true);
    scene.add(symbol);
    symbolRef.current = symbol;

    camera.position.set(0, 0, 100);
    camera.lookAt(0, 0, 0);

    return () => {
      scene.remove(particles);
      scene.remove(symbol);
      particleGeometry.dispose();
      particleMaterial.dispose();
    };
  }, [particleGeometry, particleMaterial, scene, camera, symbolGeometry]);

  useFrame((state, delta) => {
    const elapsed = (performance.now() - startTimeRef.current) / 1000;
    const progress = Math.min(1, elapsed / 50);

    if (particleMaterial) {
      particleMaterial.uniforms.uTime.value = elapsed;
      particleMaterial.uniforms.uProgress.value = progress;
    }

    if (progress < 0.2) {
      phaseRef.current = 0;
      particleMaterial!.uniforms.uPhase.value = 0;
    } else if (progress < 0.4) {
      phaseRef.current = 1;
      particleMaterial!.uniforms.uPhase.value = (progress - 0.2) / 0.2;
    } else if (progress < 0.6) {
      phaseRef.current = 2;
      particleMaterial!.uniforms.uPhase.value = 1;
    } else if (progress < 0.8) {
      phaseRef.current = 3;
      particleMaterial!.uniforms.uPhase.value = 1;
    } else {
      phaseRef.current = 4;
    }

    if (particlesRef.current) {
      particlesRef.current.rotation.y += delta * 0.01;
      particlesRef.current.rotation.x += delta * 0.005;
    }

    if (symbolRef.current) {
      if (progress > 0.5 && !symbolRef.current.visible) {
        symbolRef.current.visible = true;
        gsap.to(symbolRef.current.scale, { x: 1, y: 1, z: 1, duration: 2, ease: 'elastic.out(1, 0.5)' });
      }

      if (symbolRef.current.visible) {
        symbolRef.current.rotation.y += delta * 0.05;
        symbolRef.current.rotation.x += delta * 0.02;

        const { particles, particlesGeo } = symbolRef.current.userData;
        if (particles && particlesGeo) {
          const positions = particlesGeo.attributes.position.array as Float32Array;
          const angles = particlesGeo.attributes.aAngle.array as Float32Array;
          const distances = particlesGeo.attributes.aDistance.array as Float32Array;
          const count = positions.length / 3;

          for (let i = 0; i < count; i++) {
            angles[i] += delta * (0.5 + (i % 5) * 0.2);
            const r = distances[i] * (1 + Math.sin(elapsed * 2 + i) * 0.2);
            positions[i * 3] = r * Math.sin(angles[i]);
            positions[i * 3 + 2] = r * Math.cos(angles[i]);
            positions[i * 3 + 1] = Math.sin(elapsed * 3 + i * 0.5) * 2;
          }
          particlesGeo.attributes.position.needsUpdate = true;
        }
      }
    }

    if (progress > 0.85) {
      const fadeProgress = (progress - 0.85) / 0.15;
      if (particleMaterial) {
        particleMaterial.uniforms.uIntensity.value = 1.5 * (1 - fadeProgress);
      }
      if (symbolRef.current) {
        symbolRef.current.scale.setScalar(1 - fadeProgress);
        symbolRef.current.children.forEach((child: any) => {
          if (child.material) {
            if (child.material.opacity !== undefined) {
              child.material.opacity = 1 - fadeProgress;
            }
            if (child.material.emissiveIntensity !== undefined) {
              child.material.emissiveIntensity *= (1 - fadeProgress);
            }
          }
        });
      }
    }

    camera.position.z = 100 - progress * 50;
    camera.lookAt(0, 0, 0);

    setProgress(progress);
  });

  return (
    <>
      <points geometry={particleGeometry} material={particleMaterial} />
      <group ref={symbolRef} />
    </>
  );
}