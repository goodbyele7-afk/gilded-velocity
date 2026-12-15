import * as THREE from "three";
import metalVertex from "./shaders/metal.vert.glsl?raw";
import metalFragment from "./shaders/metal.frag.glsl?raw";
import diamondVertex from "./shaders/diamond.vert.glsl?raw";
import diamondFragment from "./shaders/diamond.frag.glsl?raw";

export const shared = {
  uTime: { value: 0 }, uPulse: { value: 0 }, uPulseAge: { value: 0 },
  uPulseOrigin: { value: new THREE.Vector3(0, .4, 0) },
};
export function createMaterials(studio) {
  const make = (name, params) => new THREE.ShaderMaterial({
    name, vertexShader: metalVertex, fragmentShader: metalFragment,
    uniforms: {
      ...shared, uStudio: { value: studio.sharp }, uStudioSoft: { value: studio.soft },
      uBase: { value: new THREE.Color(params.base || "#9c9c9c") },
      uTint: { value: new THREE.Color(params.tint || params.base || "#ffffff") },
      uMetalness: { value: params.metal ?? 1 }, uRoughness: { value: params.rough ?? .2 },
      uIridescence: { value: params.iri ?? 0 }, uExposure: { value: (params.exposure ?? 1.05) * .07 },
    },
  });
  const materials = {
    champagne: make("liquid champagne", { base: "#bda988", tint: "#ffe3bb", rough: .105, iri: .12 }),
    rose: make("rose-gold feather", { base: "#c68c80", tint: "#ffc5ae", rough: .17, iri: .36 }),
    blush: make("sunset satin", { base: "#bf786e", tint: "#ffd4c0", rough: .24, iri: .48 }),
    pearl: make("warm pearl", { base: "#d1b897", tint: "#fff2d4", rough: .23, iri: .24 }),
    gold: make("polished honey", { base: "#c29250", tint: "#ffd699", rough: .125, iri: .16 }),
    dark: make("obsidian steel", { base: "#222b36", tint: "#b2c4d6", rough: .14, iri: .16 }),
    steel: make("machined titanium", { base: "#788798", tint: "#e3f3ff", rough: .22, iri: .12 }),
    leather: make("quilted saddle", { base: "#482d2b", tint: "#a77665", rough: .49, iri: 0, metal: .34 }),
    rubber: make("graphite rubber", { base: "#111920", tint: "#86929a", rough: .59, iri: 0, metal: .24 }),
    amber: make("amber enamel", { base: "#e6a042", tint: "#ffd896", rough: .09, iri: .24 }),
    aqua: make("lagoon enamel", { base: "#4f9eaa", tint: "#a8ecf6", rough: .12, iri: .27 }),
    ruby: make("pigeon-eye garnet", { base: "#9e3835", tint: "#ffb290", rough: .07, iri: .35 }),
    ink: make("eye obsidian", { base: "#090c12", tint: "#6d7b8b", rough: .035, iri: 0, metal: .65, exposure: .9 }),
    diamond: new THREE.ShaderMaterial({
      name: "brilliant-cut diamond", vertexShader: diamondVertex, fragmentShader: diamondFragment,
      uniforms: { ...shared, uStudio: { value: studio.sharp }, uStudioSoft: { value: studio.soft }, uIor: { value: 2.42 }, uDispersion: { value: 1 }, uReflect: { value: 1 }, uExposure: { value: .086 } },
    }),
  };
  return materials;
}

export const PALETTES = {
  aurora: { label: "Rose aurora", name: "Aurora", swatch: ["#f6c6ad", "#c5a06f", "#a4dbe8"],
    values: { champagne: { base: "#c9ab88", tint: "#ffdfb2", iri: .15 }, rose: { base: "#ce8f80", tint: "#ffc2aa", iri: .36 }, blush: { base: "#b7746e", tint: "#ffc9b8", iri: .48 }, gold: { base: "#d2a361", tint: "#ffe0aa", iri: .12 }, diamond: { ior: 2.42, dispersion: 1.35, exposure: 1.24 } } },
  arctic: { label: "Glacier chrome", name: "Glacier", swatch: ["#eef8ff", "#7fa8bd", "#b8e4f8"],
    values: { champagne: { base: "#b6c7d5", tint: "#e8f8ff", iri: .32 }, rose: { base: "#91a9bd", tint: "#c1e8ff", iri: .68 }, blush: { base: "#748ca3", tint: "#b1daf5", iri: .72 }, gold: { base: "#a6c3d5", tint: "#e1f7ff", iri: .38 }, diamond: { ior: 2.42, dispersion: 1.75, exposure: 1.28 } } },
  solar: { label: "Liquid solar", name: "Solar", swatch: ["#ffe1a3", "#efac60", "#cc704b"],
    values: { champagne: { base: "#cfa35e", tint: "#ffe6ac", iri: .2 }, rose: { base: "#d7934b", tint: "#ffe1a6", iri: .3 }, blush: { base: "#bf713e", tint: "#ffd09a", iri: .38 }, gold: { base: "#e0ad53", tint: "#fff0bc", iri: .21 }, diamond: { ior: 2.42, dispersion: 1.12, exposure: 1.22 } } },
};