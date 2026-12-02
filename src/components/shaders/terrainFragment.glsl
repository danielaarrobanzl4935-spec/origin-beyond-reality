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