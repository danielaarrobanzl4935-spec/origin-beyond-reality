uniform float uTime;
uniform float uProgress;
uniform vec3 uCameraPosition;
uniform vec3 uBlackHoleCenter;
uniform float uEventHorizonRadius;
uniform float uAccretionDiskRadius;
uniform sampler2D uStarTexture;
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

  for (int i = 0; i < 5; i++) {
    float layer = float(i) * 0.2 + 0.2;
    vec2 starUv = uv * (1.0 + layer * 2.0) + vec2(time * 0.001 * layer, 0.0);
    float stars = 0.0;

    vec2 g = fract(starUv * 100.0);
    vec2 id = floor(starUv * 100.0);
    float starHash = hash(id);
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

  return color;
}

void main() {
  vec3 viewDir = normalize(vWorldPosition - uCameraPosition);
  vec3 bhDir = normalize(uBlackHoleCenter - vWorldPosition);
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
  else if (distToCenter < accretionOuter) {
    vec2 diskUv = (vWorldPosition.xz - uBlackHoleCenter.xz) / accretionOuter;
    vec3 diskColor = accretionDisk(diskUv, uTime);
    color = diskColor;

    float lensStrength = smoothstep(accretionOuter, photonSphere, distToCenter);
    vec3 lensedDir = gravitationalLensing(viewDir, uBlackHoleCenter, eventHorizon, uTime);
    vec3 stars = starfield(lensedDir, uTime);
    color += stars * lensStrength * 0.5;

    float distortion = sin(distToCenter * 10.0 + uTime * 2.0) * 0.02 * uDistortionStrength;
    alpha = 1.0;
  }
  else {
    float lensStrength = smoothstep(accretionOuter * 3.0, accretionOuter, distToCenter);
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