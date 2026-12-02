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

vec3 swissTurbulence(vec3 p, float time) {
  p += vec3(time * 0.01, time * 0.005, time * 0.002);
  float n = ridgeNoise(p, 5);
  return vec3(n);
}

void main() {
  vec3 pos = vWorldPosition * 0.01;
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

  float alpha = density * 0.6;

  gl_FragColor = vec4(color, alpha);

  if (alpha < 0.01) discard;
}