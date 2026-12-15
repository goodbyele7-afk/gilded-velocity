precision highp float;
uniform sampler2D uStudio;
uniform sampler2D uStudioSoft;
uniform float uTime;
uniform float uRoughness;
uniform float uMetalness;
uniform float uIridescence;
uniform float uExposure;
uniform vec3 uBase;
uniform vec3 uTint;
uniform vec3 uPulseOrigin;
uniform float uPulse;
uniform float uPulseAge;
varying vec3 vWorldPosition;
varying vec3 vWorldNormal;
varying vec2 vUv;

vec3 sampleStudio(vec3 dir, float lod) {
  // Equirectangular projection; the soft map is sampled separately for satin lobes.
  vec2 uv = vec2(atan(dir.z, dir.x) / 6.28318530718 + 0.5, asin(clamp(dir.y, -1.0, 1.0)) / 3.14159265359 + 0.5);
  return texture2D(uStudio, uv).rgb;
}
vec3 thinFilm(float mu) {
  // Interference colours of a sub-micron oxide coating. Peaks follow 2*n*d*mu / wavelength.
  vec3 phase = 6.2831853 * (2.0 * 1.38 * 320.0 * mu) / vec3(650.0, 540.0, 455.0);
  return 0.5 + 0.5 * cos(phase);
}
void main() {
  vec3 N = normalize(vWorldNormal);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorldPosition);
  float NdotV = max(dot(N, V), 0.0001);
  vec3 R = reflect(-V, N);

  // Two differently soft reflection bands give the alloy depth at grazing angles.
  float a = max(uRoughness * uRoughness, 0.0005);
  vec3 sharp = sampleStudio(R, 0.25);
  vec2 softUv = vec2(atan(R.z, R.x) / 6.28318530718 + 0.5, asin(clamp(R.y, -1.0, 1.0)) / 3.14159265359 + 0.5);
  vec3 soft = texture2D(uStudioSoft, softUv).rgb;
  vec3 env = mix(sharp, soft, .25 + .58 * smoothstep(0.03, 0.42, uRoughness));
  vec3 F0 = mix(uBase, uTint, uMetalness);
  vec3 F = F0 + (max(vec3(1.0 - uRoughness), F0) - F0) * pow(1.0 - NdotV, 5.0);
  vec3 diffuse = uBase * (1.0 - uMetalness) * (0.34 + 0.66 * (N.y * 0.5 + 0.5));
  vec3 metal = env * F;

  // A continuous hue cycle when the alloy is heated by grazing light.
  vec3 film = thinFilm(NdotV);
  float shimmer = 0.6 + 0.4 * sin(dot(N, vec3(5.0, 4.0, 3.0)) + uTime * 0.65);
  float irid = uIridescence * (0.24 + 0.76 * pow(1.0 - NdotV, 1.55));
  metal = mix(metal, metal * (0.50 + 1.16 * film), irid *.72);
  metal += film * film * uIridescence * shimmer * 0.072;

  // A specular glint that travels across the sculpture on "Shine" or while turning.
  float dist = distance(vWorldPosition, uPulseOrigin);
  float band = exp(-pow((dist - uPulseAge * 4.8) * 1.45, 2.0)) * uPulse;
  metal += band * (0.32 + 1.05 * film) * (0.25 + pow(1.0 - NdotV, 1.45));

  // Direct key light in world space: a tight polished lobe plus a broad satin lobe.
  vec3 L = normalize(vec3(4.5, 7.5, 6.5));
  vec3 H = normalize(L + V);
  float NdotL = max(dot(N, L), 0.0);
  float gloss = mix(1100.0, 26.0, uRoughness * uRoughness);
  float spec = pow(max(dot(N, H), 0.0), gloss) * gloss * 0.035;
  float broad = pow(max(dot(N, H), 0.0), 18.0) * 0.2;
  vec3 direct = (F * (spec + broad) + uBase * (1.0 - uMetalness) * NdotL * 0.42);

  // Faint rim from the two coloured fill lights.
  float fres = pow(1.0 - NdotV, 3.0);
  vec3 rim = mix(vec3(0.48, 0.28, 0.12), vec3(0.14, 0.34, 0.42), smoothstep(-0.7, 0.7, N.x));
  vec3 color = diffuse + metal + direct + rim * fres * (0.28 + 0.34 * uIridescence);
  gl_FragColor = vec4(color * uExposure, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}