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