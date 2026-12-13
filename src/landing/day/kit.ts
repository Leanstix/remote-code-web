import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// Everything painted in one go shares this, so a whole town is a handful of draw calls.
export const paint = new THREE.MeshLambertMaterial({ vertexColors: true });

// Building the town takes a while, so it hands the page back to the browser whenever it has held it for long enough.
let held = 0;
export const pause = () => { const now = performance.now(); if (now - held < 9) return; return new Promise<void>(next => setTimeout(() => { held = performance.now(); next(); })); };

// Collects coloured solids and turns them into a single mesh. Positions name the bottom of boxes and rods.
export class Shape {
  private parts: THREE.BufferGeometry[] = [];
  private base = new THREE.Matrix4();
  within(base: THREE.Matrix4, draw: (shape: this) => void) { const before = this.base; this.base = before.clone().multiply(base); draw(this); this.base = before; return this; }
  put(source: THREE.BufferGeometry, color: THREE.ColorRepresentation, x = 0, y = 0, z = 0, turn: [number, number, number] = [0, 0, 0], size: [number, number, number] = [1, 1, 1]) {
    source.deleteAttribute('uv');
    // Triangles share their corners, which is most of the work saved on modest graphics.
    const geometry = source.index ? source : mergeVertices(source, 1e-4);
    const { r, g, b } = new THREE.Color(color), count = geometry.getAttribute('position').count, colors = new Float32Array(count * 3);
    for (let index = 0; index < count; index++) colors.set([r, g, b], index * 3);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...size)).premultiply(this.base));
    this.parts.push(geometry);
    return this;
  }
  box(width: number, height: number, depth: number, color: THREE.ColorRepresentation, x = 0, y = 0, z = 0, round = 0, turn = 0) {
    return this.put(round ? new RoundedBoxGeometry(width, height, depth, Math.max(width, height, depth) > 2.5 && round > .06 ? 2 : 1, Math.min(round, width / 2, height / 2, depth / 2)) : new THREE.BoxGeometry(width, height, depth), color, x, y + height / 2, z, [0, turn, 0]);
  }
  rod(top: number, bottom: number, height: number, color: THREE.ColorRepresentation, x = 0, y = 0, z = 0, sides = 12) { return this.put(new THREE.CylinderGeometry(top, bottom, height, sides), color, x, y + height / 2, z); }
  ball(radius: number, color: THREE.ColorRepresentation, x = 0, y = 0, z = 0, size: [number, number, number] = [1, 1, 1], detail = 16) { return this.put(new THREE.SphereGeometry(radius, detail, Math.ceil(detail * .65)), color, x, y, z, [0, 0, 0], size); }
  // Freezes something built from several meshes in the position it has now.
  freeze(object: THREE.Object3D) {
    object.updateMatrixWorld(true);
    object.traverse(item => { if (item instanceof THREE.Mesh && item.visible && item.material === paint) this.parts.push((item.geometry as THREE.BufferGeometry).clone().applyMatrix4(item.matrixWorld).applyMatrix4(this.base)); });
    return this;
  }
  // Cut like a cake round the middle of the town, so only the slices in view are drawn.
  async slices(count: number, material: THREE.Material = paint, shadow = true) {
    const group = new THREE.Group(), parts = this.parts, middle = new THREE.Vector3();
    const slice = (part: THREE.BufferGeometry) => { part.computeBoundingBox(); part.boundingBox!.getCenter(middle); return Math.floor((Math.atan2(middle.z, middle.x) / Math.PI / 2 + .5) * count) % count; };
    for (let index = 0; index < count; index++) { this.parts = parts.filter(part => slice(part) === index); if (this.parts.length) group.add(this.mesh(material, shadow)); await pause(); }
    this.parts = parts;
    return group;
  }
  mesh(material: THREE.Material = paint, shadow = true) {
    const mesh = new THREE.Mesh(mergeGeometries(this.parts), material);
    mesh.castShadow = mesh.receiveShadow = shadow;
    return mesh;
  }
}

export { track } from './curve';
// 1 between the moments given, rising and falling over `soft`.
export const during = (moment: number, soft: number, ...spans: [number, number][]) => Math.max(0, ...spans.map(([from, to]) => Math.min(rise(moment, from, from + soft), 1 - rise(moment, to - soft, to))));
export const rise = (value: number, from: number, to: number) => { const t = Math.min(1, Math.max(0, (value - from) / (to - from))); return t * t * (3 - 2 * t); };
export const mix = (from: number, to: number, weight: number) => from + (to - from) * weight;
export function random(seed: number) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function drawn(width: number, height: number, draw: (pen: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  draw(canvas.getContext('2d')!);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
  return texture;
}
export const sign = (text: string, width: number, height: number, ink: string, ground: string | null) => drawn(width, height, pen => {
  if (ground) { pen.fillStyle = ground; pen.fillRect(0, 0, width, height); }
  pen.fillStyle = ink; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.font = `600 ${height * .62}px "Geist Variable", sans-serif`; pen.fillText(text, width / 2, height * .53, width * .94);
});
