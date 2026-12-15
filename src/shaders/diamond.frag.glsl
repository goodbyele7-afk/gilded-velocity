precision highp float;
uniform sampler2D uStudio;
uniform sampler2D uStudioSoft;
uniform float uTime;
uniform float uIor;
uniform float uDispersion;
uniform float uExposure;
uniform float uReflect;
uniform float uPulse;
uniform float uPulseAge;
uniform vec3 uPulseOrigin;
varying vec3 vWorldPosition;
varying vec3 vWorldNormal;
varying vec3 vLocalPosition;
varying float vFacet;
varying vec2 vUv;

vec3 studio(vec3 dir, float softness) {
  vec2 uv = vec2(atan(dir.z, dir.x) / 6.28318530718 + 0.5, asin(clamp(dir.y, -1.0, 1.0)) / 3.14159265359 + 0.5);
  return mix(texture2D(uStudio, uv).rgb, texture2D(uStudioSoft, uv).rgb, softness);
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec3 N = normalize(vWorldNormal);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorldPosition);
  vec3 P = vLocalPosition;
  float NdotV = max(dot(N, V), 0.001);
  // Each crystal plate has a subtly different angle and interference path.
  float grain = hash(floor(P.xz * 13.0 + P.y * 7.0));
  vec3 micro = normalize(vec3(sin(grain * 74.0), cos(grain * 47.0), sin(grain * 97.0 + 1.7)));
  N = normalize(N + micro * .16 + vec3(dFdx(vFacet), dFdy(vFacet), 0.0) * .35);
  float f0 = (uIor - 1.0) / (uIor + 1.0);
  float fresnel = f0 + (1.0 - f0) * pow(1.0 - NdotV, 5.0);
  fresnel = clamp(fresnel * uReflect, 0.0, 1.0);
  vec3 R = reflect(-V, N);
  vec3 env = studio(R, .12);
  vec3 reflection = env * mix(vec3(.79,.91,1.0), vec3(1.0), fresnel);

  // Refract the view ray into the crystal, then bend it again at an imaginary rear facet.
  vec3 T = refract(-V, N, 1.0 / uIor);
  vec3 innerN = normalize(N * -1.0 + micro * .5 + vec3(.12, .32, .06));
  float angle = dot(T, innerN);
  float eta = 1.0 / uIor;
  float k = 1.0 - eta * eta * (1.0 - angle * angle);
  vec3 T2 = k > 0.0 ? eta * T - (eta * angle + sqrt(k)) * innerN : reflect(T, innerN);
  float spread = uDispersion * .022;
  vec3 transmitted = vec3(
    studio(T2, .78).r * (1.05 - spread),
    studio(normalize(T2 + innerN * .10), .70).g,
    studio(normalize(T2 - innerN * .16), .64).b * (1.03 + spread * 4.0)
  );
  // A faint cool body tint keeps the glass from disappearing in dark areas.
  vec3 body = vec3(.26, .38, .45) * (0.20 + .8 * pow(max(1.0 - NdotV, 0.0), .6));
  vec3 col = mix(transmitted * vec3(.88, .95, 1.0) + body, reflection, fresnel);

  // Caustic sparks: sharp, sparse, driven by surface position and studio direction.
  float facets = pow(abs(sin(dot(N, R) * 14.0 + dot(P, vec3(5.2, 7.8, 4.1)))), 14.0);
  float flash = pow(max(dot(R, normalize(vec3(.42, .72, .55))), 0.0), 230.0);
  float prism = pow(max(sin(dot(N, V) * 11.0 + P.x * 2.8 + P.y * 4.7), 0.0), 12.0);
  col += vec3(.66, .86, 1.0) * facets * .58 + vec3(1.0, .88, .72) * flash * 6.0;
  col += (vec3(.64, .82, 1.0) * 0.9 + .45 * cos(6.2831 * (vec3(.75, .4, .16) + prism + grain * .3))) * prism * .19;
  // A travelling spectral glint passes through every facet.
  float d = distance(vWorldPosition, uPulseOrigin);
  float wave = exp(-pow((d - uPulseAge * 4.8) * 1.7, 2.0));
  col += wave * uPulse * (vec3(1.0, .86, .65) * .38 + vec3(.15, .36, .65) * facets);
  // Thin edge scattering along polished ridges, not a thick outline.
  float rim = pow(1.0 - NdotV, 3.0);
  col += vec3(.58, .82, 1.0) * rim * .25 * uReflect;
  gl_FragColor = vec4(col * uExposure, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}