'use client';

import { useRef, useEffect, useMemo } from 'react';
import { useFrame, useThree, useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { Text } from '@react-three/drei';
import gsap from 'gsap';
import { useStore } from '@/store';

const vertexShader = `
uniform float uTime;
uniform float uProgress;
uniform float uPixelRatio;

attribute float aIndex;
attribute vec3 aTargetPosition;
attribute vec4 aColor;
attribute float aSize;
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

  float formation = smoothstep(0.0, 1.0, uProgress - aPhase * 0.05);
  vFormation = formation;

  vec3 noise = snoiseVec3(pos * 0.3 + uTime * 0.2) * 5.0 * (1.0 - formation);

  pos = mix(pos, target, formation);
  pos += noise * (1.0 - formation);

  float pulse = sin(uTime * 3.0 + aIndex * 0.5) * 0.1;
  vSize *= (1.0 + pulse) * formation;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_PointSize = vSize * uPixelRatio * (100.0 / -mvPosition.z);
  gl_PointSize = max(1.0, gl_PointSize);
  gl_Position = projectionMatrix * mvPosition;

  vAlpha = aColor.a * formation;
}
`;

const fragmentShader = `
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

  float star = step(0.95, length(uv - 0.5)) * step(length(uv - 0.5), 0.5) * 0.3;
  alpha = max(alpha, star);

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
`;

interface ParticleGeometry extends THREE.BufferGeometry {
  setAttributes: (attrs: any) => void;
}

export function EntryScene() {
  const { setLoading, setLoadingProgress, setChapter, currentChapter } = useStore();
  const { scene, camera, gl } = useThree();
  const particlesRef = useRef<THREE.Points | null>(null);
  const geometryRef = useRef<THREE.BufferGeometry | null>(null);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);
  const textRef = useRef<THREE.Group | null>(null);
  const progressRef = useRef(0);
  const phaseRef = useRef(0);
  const startTimeRef = useRef(performance.now());

  const particleCount = 15000;

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const targetPositions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 4);
    const sizes = new Float32Array(particleCount);
    const indices = new Float32Array(particleCount);
    const phases = new Float32Array(particleCount);

    const text = 'ORIGIN';
    const fontSize = 8;
    const letterSpacing = 0.15;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    canvas.width = 1024;
    canvas.height = 256;
    ctx.font = 'bold 200px Syne, sans-serif';
    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const textPixels: number[][] = [];
    for (let y = 0; y < canvas.height; y += 2) {
      for (let x = 0; x < canvas.width; x += 2) {
        const idx = (y * canvas.width + x) * 4;
        if (imageData.data[idx] > 128) {
          textPixels.push([
            (x - canvas.width / 2) * 0.02,
            (canvas.height / 2 - y) * 0.02,
            0
          ]);
        }
      }
    }

    for (let i = 0; i < particleCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const radius = 15 + Math.random() * 10;

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      const targetIdx = Math.floor(Math.random() * textPixels.length);
      targetPositions[i * 3] = textPixels[targetIdx][0];
      targetPositions[i * 3 + 1] = textPixels[targetIdx][1];
      targetPositions[i * 3 + 2] = textPixels[targetIdx][2] + (Math.random() - 0.5) * 2;

      const colorChoice = Math.random();
      if (colorChoice < 0.33) {
        colors[i * 4] = 0.0; colors[i * 4 + 1] = 0.8; colors[i * 4 + 2] = 1.0; colors[i * 4 + 3] = 1.0;
      } else if (colorChoice < 0.66) {
        colors[i * 4] = 0.6; colors[i * 4 + 1] = 0.2; colors[i * 4 + 2] = 1.0; colors[i * 4 + 3] = 1.0;
      } else {
        colors[i * 4] = 1.0; colors[i * 4 + 1] = 0.4; colors[i * 4 + 2] = 0.2; colors[i * 4 + 3] = 1.0;
      }

      sizes[i] = 1.5 + Math.random() * 1.5;
      indices[i] = i;
      phases[i] = Math.random();
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aTargetPosition', new THREE.BufferAttribute(targetPositions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 4));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aIndex', new THREE.BufferAttribute(indices, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    geometryRef.current = geo;
    return geo;
  }, []);

  const material = useMemo(() => {
    const mat = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uColorA: { value: new THREE.Color(0x00ccff) },
        uColorB: { value: new THREE.Color(0x9933ff) },
        uColorC: { value: new THREE.Color(0xff6633) },
        uIntensity: { value: 1.5 },
      },
    });
    materialRef.current = mat;
    return mat;
  }, []);

  useEffect(() => {
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    scene.add(points);
    particlesRef.current = points;

    setLoading(true);
    setLoadingProgress(0);

    const tl = gsap.timeline({
      onUpdate: () => {
        setLoadingProgress(progressRef.current * 100);
      },
      onComplete: () => {
        setLoading(false);
        setTimeout(() => {
          gsap.to({}, {
            duration: 1,
            onComplete: () => setChapter('awakening'),
          });
        }, 2000);
      }
    });

    tl.to(progressRef, { current: 0.3, duration: 2, ease: 'power2.out' })
      .to(progressRef, { current: 0.6, duration: 1.5, ease: 'power2.inOut' })
      .to(progressRef, { current: 1, duration: 2, ease: 'power2.in' });

    gsap.to({}, {
      duration: 5.5,
      onUpdate: () => {
        phaseRef.current = Math.min(1, phaseRef.current + 0.002);
      }
    });

    return () => {
      scene.remove(points);
      geometry.dispose();
      material.dispose();
      tl.kill();
    };
  }, [geometry, material, scene, setLoading, setLoadingProgress, setChapter]);

  useFrame((state, delta) => {
    const elapsed = (performance.now() - startTimeRef.current) / 1000;

    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = elapsed;
      materialRef.current.uniforms.uProgress.value = progressRef.current;
    }

    if (particlesRef.current) {
      particlesRef.current.rotation.y += delta * 0.02;
      particlesRef.current.rotation.x += delta * 0.01;
    }

    if (textRef.current) {
      textRef.current.rotation.y += delta * 0.01;
    }
  });

  return (
    <>
      <points geometry={geometry} material={material} />
    </>
  );
}