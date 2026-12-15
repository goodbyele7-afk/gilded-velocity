varying vec3 vWorldPosition;
varying vec3 vWorldNormal;
varying vec3 vLocalPosition;
varying float vFacet;
varying vec2 vUv;
attribute float aFacet;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPosition = world.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vLocalPosition = position;
  vFacet = aFacet;
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * world;
}