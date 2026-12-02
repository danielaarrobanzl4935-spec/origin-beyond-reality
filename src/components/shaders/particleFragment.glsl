uniform float uTime;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;
uniform float uIntensity;

varying vec4 vColor;
varying float vSize;
varying float vAlpha;
varying vec3 vPosition;
varying float vDistortion;

float circle(vec2 uv, float radius, float feather) {
  float dist = length(uv - 0.5);
  return smoothstep(radius, radius - feather, dist);
}

float star(vec2 uv, float rays, float radius, float feather) {
  uv -= 0.5;
  float angle = atan(uv.y, uv.x);
  float dist = length(uv);
  float a = sin(angle * rays * 0.5) * 0.5 + 0.5;
  float r = radius * a;
  return smoothstep(r, r - feather, dist);
}

void main() {
  vec2 uv = gl_PointCoord;

  float alpha = circle(uv, 0.45, 0.15);

  float starAlpha = star(uv, 5.0, 0.5, 0.05) * 0.3;
  alpha = max(alpha, starAlpha);

  vec3 baseColor = mix(uColorA, uColorB, vColor.g);
  baseColor = mix(baseColor, uColorC, vColor.b);

  float pulse = sin(uTime * 3.0 + vPosition.x * 0.1) * 0.1 + 0.9;
  baseColor *= pulse * uIntensity;

  float edgeGlow = smoothstep(0.3, 0.45, length(uv - 0.5));
  baseColor += vec3(1.0, 0.8, 0.4) * edgeGlow * 0.5 * vAlpha;

  float distortionGlow = vDistortion * 0.3;
  baseColor += vec3(0.0, 0.5, 1.0) * distortionGlow;

  gl_FragColor = vec4(baseColor, alpha * vAlpha);

  if (gl_FragColor.a < 0.01) discard;
}