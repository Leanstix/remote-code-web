import * as THREE from 'three';
import { drawn, pause, random, Shape, sign } from './kit';
import { looks, seated } from './person';

// The town is a round island with one street. Places are given by how far along the street they are and how far
// out from its middle: the shops are on the inside (negative) and the water on the outside.
export const RADIUS = 56, LOOP = 2 * Math.PI * RADIUS;
export const spot = (along: number, out: number, up = 0, into = new THREE.Vector3()) => into.set((RADIUS + out) * Math.cos(along / RADIUS), up, -(RADIUS + out) * Math.sin(along / RADIUS));
export const turnAt = (along: number) => along / RADIUS + Math.PI / 2;
const place = (along: number, out: number, up = 0, face = 0) => new THREE.Matrix4().makeRotationY(turnAt(along) + face).setPosition(spot(along, out, up));

export const places = { home: 0, firstStop: 11.7, park: 72, mall: 134, mallStop: 118, cafe: 160, bench: 188, lastStop: 200.7, homeStop: LOOP - 12 };
const free: [number, number][] = [[-11, 11], [58, 96], [121, 147], [152, 169], [178, 200]];
const pastel = ['#F6E7D8', '#FFD0BC', '#CFCBF5', '#BCD0FA', '#C4E6D6', '#F7C6CC', '#FBE3A6', '#E9E6F5'];
const wood = '#B9825A', metal = '#4A5185', cream = '#FFF6EC';

export type Bus = { root: THREE.Group; doors: THREE.Object3D[]; wheels: THREE.Object3D[] };

function ring(inner: number, outer: number, top: number, color: string) {
  return new Shape().put(new THREE.LatheGeometry([[outer, 0], [outer, top], [inner, top], [inner, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 180), color);
}
const glow = (size: number, color: string) => {
  const material = new THREE.SpriteMaterial({ map: halo(), color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 });
  const sprite = new THREE.Sprite(material); sprite.scale.setScalar(size); return sprite;
};
let haloTexture: THREE.Texture | undefined;
const halo = () => haloTexture ??= drawn(128, 128, pen => { const light = pen.createRadialGradient(64, 64, 0, 64, 64, 64); light.addColorStop(0, 'rgba(255,255,255,1)'); light.addColorStop(.25, 'rgba(255,255,255,.42)'); light.addColorStop(1, 'rgba(255,255,255,0)'); pen.fillStyle = light; pen.fillRect(0, 0, 128, 128); });

function wheel(radius: number) {
  return new Shape().put(new THREE.CylinderGeometry(radius, radius, .26, 24), '#1A1D33', 0, 0, 0, [Math.PI / 2, 0, 0]).put(new THREE.CylinderGeometry(radius * .56, radius * .56, .28, 18), '#D9DCEE', 0, 0, 0, [Math.PI / 2, 0, 0])
    .box(radius * .9, .09, .3, '#8C92BA', 0, -.045, 0).put(new THREE.BoxGeometry(.09, radius * .9, .3), '#8C92BA').mesh();
}

const glass = new THREE.MeshLambertMaterial({ color: '#CFE2FF', transparent: true, opacity: .16, depthWrite: false });
export const shine = { windows: new THREE.MeshBasicMaterial({ color: '#A9C0EE' }), view: new THREE.MeshBasicMaterial({ color: '#A9C0EE' }), lamps: new THREE.MeshBasicMaterial({ color: '#FFF3D0' }), bus: new THREE.MeshBasicMaterial({ color: '#FFF6E4' }) };

// Drives towards +X. The door is at the front on the side of the shops, with two steps up to the floor.
export function makeBus(color: string, name: string, crowd: number[], close = false): Bus {
  const root = new THREE.Group(), body = new Shape(), deep = new THREE.Color(color).multiplyScalar(.8), half = 1.24;
  for (const side of [-1, 1]) {
    const parts = side > 0 ? [[-4.85, 4.85]] : [[-4.85, 2.6], [4.02, 4.85]];
    for (const [from, to] of parts) body.box(to - from, .95, .09, color, (from + to) / 2, .36, side * half, .04).box(to - from, .12, .1, cream, (from + to) / 2, 1.2, side * half).box(to - from, .34, .09, color, (from + to) / 2, 2.62, side * half);
    for (const x of side > 0 ? [-4.8, -2.95, -1.1, .75, 2.6, 4.8] : [-4.8, -2.95, -1.1, .75, 2.56, 4.06, 4.8]) body.box(.11, 1.45, .09, color, x, 1.25, side * half);
    for (const x of [-3.05, side > 0 ? 2.95 : 1.75]) body.put(new THREE.CylinderGeometry(.6, .6, .1, 28), deep, x, .5, side * (half + .01), [Math.PI / 2, 0, 0]).put(new THREE.CylinderGeometry(.53, .53, .11, 28), '#14162B', x, .48, side * (half + .012), [Math.PI / 2, 0, 0]);
  }
  body.box(9.9, .24, 2.6, color, 0, 2.86, 0, .12).box(8.6, .12, 2.1, cream, -.2, 3.06, 0, .05).box(1.4, .2, 1.2, '#D7DAEC', -2.4, 3.12, 0, .06).box(.9, .16, .9, '#D7DAEC', 1.6, 3.12, 0, .05)
    .box(9.7, .14, 2.5, '#59608F', 0, .46, 0).box(.16, .98, 2.56, color, 4.9, .34, 0, .07).box(.16, 2.5, 2.56, color, -4.88, .36, 0, .07).box(.12, .36, 2.5, color, 4.9, 2.6, 0)
    .box(.2, .18, 2.6, '#E9EAF4', 5, .3, 0, .06).box(.14, .2, 2.6, '#E9EAF4', -4.98, .3, 0, .06)
    .box(1.36, .2, .55, '#8C92BA', 3.31, .14, -1.02).box(1.36, .06, .5, '#FFC65C', 3.31, .32, -1.02).box(1.36, .05, .1, '#FFC65C', 3.31, .6, -.74)
    .box(.1, 1.1, .05, '#FFC65C', 2.66, .65, -.72).box(.7, .5, .12, '#3A4170', 4.45, .6, .62, .05).put(new THREE.TorusGeometry(.2, .024, 8, 20), '#1A1D33', 4.28, 1.28, .62, [0, Math.PI / 2, 0]);
  for (const x of [-4, -2.9, -1.7, -.5, .8, 2]) for (const z of [-.8, .8]) if (z > 0 || x < 2) body.box(.46, .1, .72, '#3A4BD0', x, .95, z, .05).box(.1, .62, .72, '#3A4BD0', x - .25, 1, z, .05).box(.07, .36, .5, '#6A7196', x, .6, z);
  for (const x of [-3.4, -1.1]) body.rod(.018, .018, 2.2, '#FFC65C', x, .6, -.34, 8);
  const driver = seated(looks[6], { type: .5 }); driver.position.set(3.95, .58, .62); body.freeze(driver).box(.46, .5, .6, '#3A4170', 3.9, .6, .62, .05);
  const seats: [number, number][] = [[-2.9, .8], [2, .8], [-1.7, -.8], [.8, .8], [-4, -.8], [-2.9, -.8]];
  crowd.forEach((look, at) => { const rider = seated(looks[look], at % 2 ? { phone: 1 } : { look: at ? .5 : -.5 }, close); rider.position.set(seats[at][0], .6, seats[at][1]); body.freeze(rider); });
  root.add(body.mesh());
  const panes = new Shape().box(9.5, 1.3, .03, '#fff', 0, 1.32, half).box(7.3, 1.3, .03, '#fff', -1.15, 1.32, -half).box(.03, 1.36, 2.4, '#fff', 4.96, 1.28, 0).mesh(glass, false); panes.renderOrder = 2; root.add(panes);
  root.add(new Shape().box(.05, .17, .34, '#fff', 5, .72, .9, .02).box(.05, .17, .34, '#fff', 5, .72, -.9, .02).box(8, .03, .12, '#fff', -.4, 2.82, 0).mesh(shine.bus, false));
  const board = new THREE.MeshBasicMaterial({ map: sign(name, 512, 64, '#FFD27A', '#14162B') });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(2.1, .27), board); front.position.set(4.975, 2.78, 0); front.rotation.y = Math.PI / 2;
  const flank = new THREE.Mesh(new THREE.PlaneGeometry(2.6, .27), board); flank.position.set(-1.6, 2.79, half + .055);
  root.add(front, flank);
  const doors = [-1, 1].map(side => { const door = new THREE.Group(), leaf = new Shape().box(.62, .1, .06, color, side * .31, .34, 0).box(.62, .1, .06, color, side * .31, 2.5, 0).box(.07, 2.2, .06, color, side * .035, .36, 0).box(.07, 2.2, .06, color, side * .6, .36, 0).mesh(); door.add(leaf); door.position.set(3.31 - side * .69, 0, -half); root.add(door); return door; });
  const wheels = [[-3.05, -1], [-3.05, 1], [2.1, -1], [2.95, 1]].map(([x, side]) => { const item = wheel(.46); item.position.set(side < 0 && x > 0 ? 1.75 : x, .46, side * 1.19); root.add(item); return item; });
  return { root, doors, wheels };
}

export function makeCar(color: string) {
  const root = new THREE.Group(), body = new Shape();
  body.box(3.9, .62, 1.7, color, 0, .34, 0, .24).box(2.1, .56, 1.48, '#C9DBFF', -.2, .9, 0, .2).box(1.9, .1, 1.4, color, -.2, 1.42, 0, .05).box(.1, .56, 1.5, color, -.2, .9, 0);
  for (const x of [-1.25, 1.25]) for (const side of [-1, 1]) body.put(new THREE.CylinderGeometry(.34, .34, .24, 18), '#1A1D33', x, .34, side * .74, [Math.PI / 2, 0, 0]).put(new THREE.CylinderGeometry(.18, .18, .26, 14), '#D9DCEE', x, .34, side * .74, [Math.PI / 2, 0, 0]);
  root.add(body.mesh(), new Shape().box(.04, .13, .3, '#fff', 1.95, .62, .55).box(.04, .13, .3, '#fff', 1.95, .62, -.55).mesh(shine.bus, false));
  return root;
}

export async function makeTown() {
  const root = new THREE.Group(), solid = new Shape(), lit = new Shape(), dark = new Shape(), lamps = new Shape(), chance = random(11), pick = <T,>(list: T[]) => list[Math.floor(chance() * list.length)];
  const glows: THREE.Sprite[] = [], pools = new THREE.Group();
  const shine2 = (along: number, out: number, up: number, size: number, color = '#FFC878') => { const light = glow(size, color); spot(along, out, up, light.position); glows.push(light); root.add(light); };

  // Ground, street and shore
  root.add(new Shape().put(new THREE.CylinderGeometry(RADIUS + 7.2, RADIUS + 7.2, 3, 160), '#A8D5A2', 0, -1.5, 0).mesh(), ring(RADIUS - 4, RADIUS + 4, .03, '#5A608C').mesh(), ring(RADIUS - 8.4, RADIUS - 4, .12, '#EFE6DF').mesh(), ring(RADIUS + 4, RADIUS + 7.4, .12, '#EFE6DF').mesh(),
    new Shape().put(new THREE.CylinderGeometry(RADIUS + 7.3, RADIUS + 15, 1.3, 120), '#F8E2B8', 0, -.72, 0).mesh());
  for (let along = 0; along < LOOP; along += LOOP / 88) solid.within(place(along, 0), shape => shape.box(1.7, .015, .13, '#E8E9F5', 0, .03, 0));
  for (const along of [5.5, 127, 181, LOOP - 6]) for (let stripe = 0; stripe < 8; stripe++) solid.within(place(along, -3.5 + stripe), shape => shape.box(2.6, .016, .5, '#F4F4FA', 0, .032, 0));

  await pause();

  // Lamps, rails and trees
  for (let along = 8; along < LOOP - 4; along += 17.2) for (const out of [-8, 7]) {
    if (out < 0 && free.some(([from, to]) => from !== 58 && along > from && along < to)) continue;
    solid.within(place(along, out), shape => shape.rod(.045, .07, 4.1, metal, 0, .1, 0, 10).put(new THREE.TorusGeometry(.42, .035, 5, 8, Math.PI / 2), metal, 0, 4.2, out < 0 ? .42 : -.42, [0, out < 0 ? Math.PI / 2 : -Math.PI / 2, 0]));
    const inward = out < 0 ? .55 : -.55;
    lamps.within(place(along, out + inward), shape => shape.ball(.16, '#fff', 0, 4.5, 0, [1, .7, 1], 8)); shine2(along, out + inward, 4.45, 3.2);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: halo(), color: '#FFB765', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); pool.rotation.x = -Math.PI / 2; spot(along, out + inward * 2, .16, pool.position); pools.add(pool); await pause();
  }
  root.add(pools);
  for (let along = 0; along < LOOP; along += 2.2) solid.within(place(along, 7.15), shape => shape.rod(.03, .03, .95, '#F7F8FF', 0, .12, 0, 4).box(2.2, .05, .05, '#F7F8FF', 0, 1.03, 0).box(2.2, .035, .035, '#F7F8FF', 0, .62, 0));
  const tree = (along: number, out: number, size = 1) => solid.within(place(along, out, .04, chance() * 6), shape => {
    const leaf = pick(['#4FA27E', '#3E8F72', '#6DB887', '#82C48A']), light = new THREE.Color(leaf).offsetHSL(.01, 0, .06);
    shape.rod(.1 * size, .16 * size, 1.8 * size, '#8A5F45', 0, 0, 0, 8).put(new THREE.IcosahedronGeometry(1.15 * size, 1), leaf, 0, 2.6 * size, 0, [0, 0, 0], [1, 1.12, 1]).put(new THREE.IcosahedronGeometry(.8 * size, 1), light, .55 * size, 3.15 * size, .3 * size).put(new THREE.IcosahedronGeometry(.7 * size, 1), leaf, -.6 * size, 2.35 * size, .35 * size);
  });
  for (let along = 24; along < LOOP - 22; along += 8.6) if (!free.some(([from, to]) => along > from - 2 && along < to + 2)) tree(along, -8.2, .8);

  // Houses and shops along the street, taller ones behind, towers in the middle
  const building = (along: number, out: number, width: number, depth: number, height: number, shop: boolean) => solid.within(place(along, out), shape => {
    const color = pick(pastel), trim = new THREE.Color(color).multiplyScalar(.84), front = depth / 2;
    shape.box(width, height, depth, color, 0, 0, 0, .1).box(width + .24, .22, depth + .24, trim, 0, height, 0, .05);
    if (chance() > .5) shape.box(width * .3, 1, depth * .3, trim, width * .18, height + .2, 0, .06).rod(.03, .03, 1.8, metal, -width * .28, height + .2, 0, 6); else shape.rod(.55, .55, 1.1, '#C98A63', -width * .22, height + .25, -.4, 14).rod(.02, .62, .45, '#8F5B40', -width * .22, height + 1.35, -.4, 14);
    const first = shop ? 3.1 : 1.2;
    if (shop) {
      const tone = pick(['#FF7352', '#2B3FE0', '#2F9E86', '#FFB454', '#E86A8A']);
      for (let stripe = 0, count = Math.round((width - .6) / .42); stripe < count; stripe++) shape.put(new THREE.BoxGeometry(.42, .05, 1.1), stripe % 2 ? '#ffffff' : tone, -width / 2 + .5 + stripe * .42, 2.5, front + .48, [.42, 0, 0]);
      shape.box(1, 2.1, .08, '#4A3D4F', width / 2 - 1, .1, front);
      lit.within(place(along, out), pane => pane.box(width - 2.4, 1.6, .06, '#fff', -.65, .6, front));
    } else shape.box(1, 2, .1, pick(['#2B3FE0', '#B5493F', '#2F6E62']), 0, .1, front, .02);
    const columns = Math.max(2, Math.floor((width - .6) / 1.55));
    for (let floor = first; floor < height - 1.3; floor += 1.75) {
      for (let column = 0; column < columns; column++) { const x = (column - (columns - 1) / 2) * 1.55; if (!shop && floor < 2 && Math.abs(x) < 1) continue; (chance() > .45 ? lit : dark).within(place(along, out), pane => pane.box(.78, 1.02, .07, '#fff', x, floor, front)); shape.box(.94, .08, .16, '#ffffff', x, floor - .08, front + .03); }
      for (const side of [-1, 1]) for (const z of depth > 5 ? [-1.5, 1.5] : [0]) (chance() > .55 ? lit : dark).within(place(along, out), pane => pane.box(.07, 1.02, .78, '#fff', side * width / 2, floor, z));
    }
  });
  for (let along = 15; along < LOOP - 13;) { const width = 5.6 + chance() * 3.4, middle = along + width / 2; if (!free.some(([from, to]) => middle + width / 2 > from && middle - width / 2 < to)) building(middle, -13, width, 6.4, 5.4 + chance() * 5.4, chance() > .35); along += width * 1.28 + .5; await pause(); }
  for (let along = 4; along < LOOP - 4;) { const width = 7 + chance() * 4; if (along < 62 || along > 92) building(along, -25.5, width * .72, 6.4, 8 + chance() * 7, false); along += width + 7; await pause(); }
  for (const [along, out, height] of [[20, -38, 20], [100, -39, 17], [150, -38, 24], [215, -37, 19], [265, -39, 26], [310, -38, 16], [335, -44, 21]]) { building(along, out, 6, 6, height, false); await pause(); }

  // The wheel in the middle of town
  const fair = new THREE.Group(), turning = new THREE.Group(), frame = new Shape();
  for (const side of [-.5, .5]) { frame.put(new THREE.TorusGeometry(7.4, .13, 5, 48), '#FF7352', 0, 0, side); for (let spoke = 0; spoke < 12; spoke++) frame.put(new THREE.BoxGeometry(.08, 14.6, .08), '#FFE8E0', 0, 0, side, [0, 0, spoke * Math.PI / 12]); }
  turning.add(frame.mesh()); turning.position.y = 9;
  const cabins = Array.from({ length: 12 }, (_unused, at) => { const cabin = new Shape().box(1.1, 1, 1, pastel[at % 8], 0, -1.1, 0, .25).box(1.2, .12, 1.1, '#2B3FE0', 0, -.12, 0, .05).mesh(); cabin.position.set(Math.cos(at * Math.PI / 6) * 7.4, Math.sin(at * Math.PI / 6) * 7.4, 0); turning.add(cabin); return cabin; });
  const legs = new Shape(); for (const side of [-1.1, 1.1]) for (const lean of [-1, 1]) legs.put(new THREE.CylinderGeometry(.14, .2, 9.6, 10), '#F7F8FF', lean * 2, 4.5, side, [0, 0, lean * .42]);
  fair.add(turning, legs.mesh()); fair.position.copy(spot(78, -44)); fair.rotation.y = turnAt(78); root.add(fair);

  await pause();

  // Park with a pond
  solid.within(place(78, -17), shape => shape.put(new THREE.CylinderGeometry(6, 6, .08, 40), '#F8E2B8', 0, .03, 0, [0, 0, 0], [1.35, 1, .8]).put(new THREE.CylinderGeometry(5.5, 5.5, .1, 40), '#7FC0E8', 0, .05, 0, [0, 0, 0], [1.35, 1, .8]));
  for (const [along, out, size] of [[61, -12, 1.2], [64, -16, 1.5], [67, -21, 1.3], [70, -12.5, 1], [84, -24, 1.4], [89, -11.5, 1.2], [92, -15, 1.5], [94, -20, 1.2], [76, -27, 1.5], [86, -12, .9]]) tree(along, out, size);
  for (const along of [181, 183.5, 193, 196]) tree(along, -13 - chance() * 3, 1 + chance() * .5);
  for (const along of [180, 186, 192, 198]) tree(along, -20 - chance() * 3, 1.3);

  const stop = (along: number, name: string) => {
    solid.within(place(along + 2.6, -7.5, .12), shape => {
      for (const x of [-1.7, 1.7]) shape.box(.08, 2.4, .08, metal, x, 0, -.5).box(.08, 2.4, .08, metal, x, 0, .45);
      shape.box(3.9, .12, 1.5, '#2B3FE0', 0, 2.4, 0, .05).box(2.6, .08, .4, wood, -.2, .46, -.3).box(.08, .46, .3, metal, -1.2, 0, -.3).box(.08, .46, .3, metal, .8, 0, -.3);
    });
    const back = new Shape().box(3.4, 1.5, .03, '#fff', 0, .75, -.5).mesh(glass, false); back.applyMatrix4(place(along + 2.6, -7.5, .12)); root.add(back);
    solid.within(place(along + .9, -4.7, .12), shape => shape.rod(.04, .04, 2.7, metal, 0, 0, 0, 8).put(new THREE.CylinderGeometry(.34, .34, .07, 28), '#2B3FE0', 0, 2.8, 0, [0, 0, Math.PI / 2]).box(.09, .22, .3, '#FFFFFF', 0, 2.71, 0, .04));
    const face = new THREE.MeshBasicMaterial({ map: sign(name, 384, 77, '#14162B', '#FFFFFF') });
    for (const turn of [0, Math.PI]) { const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .26), face); plate.applyMatrix4(place(along + .9, -4.7, 2.26, Math.PI / 2 + turn).multiply(new THREE.Matrix4().makeTranslation(0, 0, .05))); root.add(plate); }
  };
  stop(places.firstStop, 'Hill Street'); stop(places.park, 'City Park'); stop(places.mallStop, 'Harbour Mall'); stop(places.lastStop, 'Promenade'); stop(places.homeStop - 6, 'Hill Street');

  await pause();

  // Home, open at the front
  const home = new THREE.Group(); home.applyMatrix4(place(0, -13)); root.add(home);
  const house = new Shape().box(11, .3, 6.6, '#F3EBE2', 0, 0, .2, .05).box(10.2, .04, 5.4, '#D9A87C', 0, .29, -.1).box(10.4, 3.3, .22, '#FFE6D8', 0, .3, -2.75).box(.22, 3.3, 5.5, '#FFDCCB', -5.1, .3, -.1).box(.22, 3.3, 5.5, '#FFDCCB', 5.1, .3, -.1)
    .box(.7, 3.3, .2, '#FFF6EC', 2.25, .3, 2.55).box(1.15, 3.3, .2, '#FFF6EC', 4.55, .3, 2.55).box(2, .9, .2, '#FFF6EC', 3.25, 2.7, 2.55).box(.18, 3.3, .2, '#FFF6EC', -5.1, .3, 2.55).box(10.4, .34, .24, '#FFF6EC', 0, 3.3, 2.55)
    .box(3, .22, 1.5, '#E3D6CB', 3.25, 0, 3.4, .04).box(2, .1, 3, '#E9DCD0', 3.25, 0, 4.6).box(3.6, .03, 2.4, '#8FA0F5', -.3, .33, .1, .015).box(3.2, .02, 2, '#C6CEFF', -.3, .355, .1)
    .box(.95, .07, 1.9, wood, -.28, 1.03, -.1, .03);
  for (const [x, z] of [[-.65, -.95], [.1, -.95], [-.65, .75], [.1, .75]]) house.box(.07, .72, .07, '#8F5B40', x, .33, z);
  house.box(.05, .56, .92, '#1A1D33', .02, 1.3, -.1, .02).box(.24, .03, .3, '#1A1D33', .02, 1.1, -.1).box(.04, .24, .05, '#1A1D33', .04, 1.1, -.1).box(.2, .025, .56, '#F4F4FA', -.48, 1.1, -.1, .01).rod(.05, .042, .11, '#FF7352', -.35, 1.1, .5)
    .box(.52, .09, .52, '#2B3FE0', -1.28, .78, -.1, .04).box(.09, .62, .5, '#2B3FE0', -1.58, .9, -.1, .04).rod(.03, .03, .42, '#1A1D33', -1.28, .37, -.1).put(new THREE.CylinderGeometry(.28, .3, .05, 16), '#1A1D33', -1.28, .36, -.1);
  // Sofa, shelf, plant, window
  house.box(2.3, .42, .95, '#2F9E86', -3.55, .36, -2.1, .14).box(2.3, .62, .26, '#278674', -3.55, .62, -2.5, .12).box(.28, .58, .95, '#278674', -4.6, .4, -2.1, .12).box(.28, .58, .95, '#278674', -2.5, .4, -2.1, .12).box(.5, .34, .16, '#FFC65C', -4.1, .78, -2.25, .07).box(.46, .32, .16, '#FF7352', -3.1, .78, -2.25, .07)
    .rod(.22, .16, .4, '#FF7352', -4.5, .33, 1.5).put(new THREE.IcosahedronGeometry(.42, 1), '#3E8F72', -4.5, 1.15, 1.5).put(new THREE.IcosahedronGeometry(.3, 1), '#57A988', -4.25, 1.45, 1.65).box(1.7, .06, .3, wood, 3.5, 1.7, -2.5).box(1.7, .06, .3, wood, 3.5, 2.4, -2.5);
  ['#2B3FE0', '#FF7352', '#FFC65C', '#2F9E86', '#E86A8A', '#7A6BEA', '#F4F1EA', '#33415F'].forEach((color, at) => house.box(.11, .34 + at % 3 * .06, .2, color, 2.86 + at * .135, 1.76, -2.48).box(.1, .3 + at % 2 * .1, .2, color, 4.1 - at * .12, 2.46, -2.48));
  house.box(2.3, 1.5, .1, '#FFFFFF', .35, 1.5, -2.66);
  const roof = new THREE.Shape([[-5.9, 0], [0, 2.5], [5.9, 0], [5.9, -.25], [0, 2.2], [-5.9, -.25]].map(([x, y]) => new THREE.Vector2(x, y)));
  house.put(new THREE.ExtrudeGeometry(roof, { depth: 6.6, bevelEnabled: false }), '#3D52E8', 0, 3.72, -3.2).put(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-5.2, 0), new THREE.Vector2(0, 2.1), new THREE.Vector2(5.2, 0)]), { depth: .2, bevelEnabled: false }), '#FFF6EC', 0, 3.6, 2.45).box(.8, 1.7, .8, '#C9705A', -2.8, 4.9, -1).box(1, .18, 1, '#FFF6EC', -2.8, 6.5, -1);
  home.add(house.mesh(), new Shape().box(1.02, 1.34, .05, '#fff', -.2, 1.58, -2.6).box(1.02, 1.34, .05, '#fff', .9, 1.58, -2.6).mesh(shine.view, false));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(.86, .5), new THREE.MeshBasicMaterial()); screen.position.set(-.008, 1.58, -.1); screen.rotation.y = -Math.PI / 2; home.add(screen);
  const door = new THREE.Group(); door.position.set(2.6, .32, 2.55); door.add(new Shape().box(1.36, 2.36, .08, '#2B3FE0', .68, 0, 0, .02).ball(.05, '#FFC65C', 1.22, 1.05, .07).box(.7, .7, .1, '#BFD0FF', .68, 1.3, 0).mesh()); home.add(door);
  home.add(new Shape().rod(.012, .012, .6, '#1A1D33', -.3, 3.05, .1, 6).rod(.1, .3, .24, '#FFC65C', -.3, 2.85, .1, 20).mesh());
  const homeGlow = glow(2.4, '#FFC27A'); homeGlow.position.set(-.3, 2.75, .12); home.add(homeGlow); glows.push(homeGlow);

  await pause();

  // Mall, with the shop he visits open at the front
  solid.within(place(places.mall, -15.5), shape => {
    shape.box(25, .1, 13, '#F5EFE8', 0, .02, 0).box(25, 8.4, .3, '#E6E8FA', 0, 0, -6.3).box(.3, 8.4, 12.4, '#CFD6F8', -12.4, 0, 0).box(.3, 8.4, 12.4, '#CFD6F8', 12.4, 0, 0).box(25.6, .5, 13.4, '#F7F8FF', 0, 8.3, 0, .12).box(25, 3.8, .4, '#2B3FE0', 0, 4.5, 6, .06).box(25, .14, 11.8, '#FFFFFF', 0, 4.3, 0);
    for (const x of [-12.2, -6.1, 6.1, 12.2]) shape.rod(.24, .24, 4.4, '#F7F8FF', x, .1, 6, 18);
    for (const x of [-6.1, 6.1]) shape.box(.2, 4.2, 12, '#EEF0FC', x, .1, -.2);
    shape.box(11.8, .02, 11.6, '#F0D9C4', 0, .12, 0);
    for (const x of [-3.1, 3.1]) { shape.box(4.4, 2.7, .08, x < 0 ? '#FFD0BC' : '#C4E6D6', x, .7, -6.1, .03); for (let row = 0; row < 3; row++) { shape.box(4.2, .06, .42, wood, x, 1 + row * .8, -5.9); for (let at = 0; at < 6; at++) if (chance() > .14) shape.box(.42, .14 + chance() * .34, .32, pick([...pastel, '#2B3FE0', '#FF7352', '#FFC65C', '#2F9E86']), x - 1.75 + at * .7, 1.06 + row * .8, -5.88, .04); } }
    // Rails of clothes, a table of folded ones and a till
    const rail = (x: number, z: number, length: number) => { shape.box(.05, 1.15, .05, '#3A4170', x - length / 2, .1, z).box(.05, 1.15, .05, '#3A4170', x + length / 2, .1, z).box(length, .04, .04, '#3A4170', x, 1.24, z); for (let at = 0; at < length / .17 - 1; at++) shape.box(.06, .56 + chance() * .16, .42, pick(['#2B3FE0', '#FF7352', '#FFC65C', '#2F9E86', '#E86A8A', '#7A6BEA', '#F4F1EA', '#33415F', '#C98A63']), x - length / 2 + .17 + at * .17, .54, z, .028, .12); };
    rail(.15, 4.1, 2.3); rail(-3.4, 2, 2.2); rail(3.6, 1, 2.2); rail(-3.2, -2.6, 2.6); rail(3.4, -3, 2.4);
    shape.box(2, .8, 1.1, wood, 0, .1, -.8, .05); for (let at = 0; at < 9; at++) shape.box(.38, .08, .34, pastel[at % 8], -.65 + at % 3 * .62, .9 + Math.floor(at / 3) * .085, -.8, .03);
    for (const x of [-9.2, 9.2]) { shape.box(3.6, .9, 1, '#3A4170', x, .1, 2, .06); for (let at = 0; at < 4; at++) shape.box(1.1, 1 + at % 2 * .5, .5, pastel[(at + (x > 0 ? 3 : 0)) % 8], x - 1.8 + at * 1.2, .1, -3.5, .1); }
  });
  lit.within(place(places.mall, -15.5), shape => shape.box(11.4, .05, .5, '#fff', 0, 4.18, 2).box(11.4, .05, .5, '#fff', 0, 4.18, -2.6).box(5.4, .05, .4, '#fff', -9.2, 4.18, 1).box(5.4, .05, .4, '#fff', 9.2, 4.18, 1));
  const wordmark = new THREE.Mesh(new THREE.PlaneGeometry(11, 2), new THREE.MeshBasicMaterial({ map: sign('Harbour Mall', 1100, 200, '#FFFFFF', null), transparent: true })); wordmark.applyMatrix4(place(places.mall, -15.5 + 6.24, 6.35)); root.add(wordmark);
  for (const [x, text, tone] of [[-9.2, 'Books', '#FF7352'], [0, 'Field & Thread', '#14162B'], [9.2, 'Records', '#2F9E86']] as const) { const board = new THREE.Mesh(new THREE.PlaneGeometry(x ? 3 : 4.6, .7), new THREE.MeshBasicMaterial({ map: sign(text, x ? 429 : 657, 100, '#FFFFFF', tone) })); board.applyMatrix4(place(places.mall, -15.5 + 5.9, 3.72).multiply(new THREE.Matrix4().makeTranslation(x, 0, 0))); root.add(board); }

  await pause();

  // Café terrace
  const cafeBulbs: THREE.Sprite[] = [];
  solid.within(place(places.cafe + 1.1, -15), shape => {
    shape.box(13, 4, 5, '#FFD0BC', 0, 0, -.5, .1).box(13.4, .3, 5.4, '#FFF6EC', 0, 4, -.5, .08).box(13, .1, 5.2, '#C9986F', 0, .03, 4.3).box(1.2, 2.3, .1, '#2F6E62', 4.6, .1, 2.02);
    for (let stripe = 0; stripe < 30; stripe++) shape.put(new THREE.BoxGeometry(.42, .05, 1.5), stripe % 2 ? '#ffffff' : '#2F9E86', -6.1 + stripe * .42, 3.1, 2.6, [.36, 0, 0]);
    const chair = (x: number, z: number, face: number) => shape.within(new THREE.Matrix4().makeRotationY(face).setPosition(x, .12, z), item => { item.box(.46, .06, .46, '#FF7352', 0, .43, 0, .025).box(.05, .5, .44, '#FF7352', -.23, .5, 0, .02); for (const a of [-.18, .18]) for (const b of [-.18, .18]) item.rod(.018, .018, .44, '#3A4170', a, 0, b, 6); });
    const table = (x: number, z: number) => { shape.rod(.52, .52, .05, cream, x, .86, z, 28).rod(.035, .035, .75, '#3A4170', x, .12, z, 10).rod(.26, .28, .04, '#3A4170', x, .12, z, 18).rod(.05, .04, .1, '#ffffff', x - .2, .91, z + .12).rod(.05, .04, .1, '#ffffff', x + .2, .91, z - .14).rod(.14, .12, .025, '#FFC65C', x + .05, .91, z + .24).ball(.07, '#E86A8A', x, 1.08, z - .02, [1, 1, 1], 10).rod(.03, .04, .12, '#7FC0E8', x, .91, z - .02); chair(x - 1.1, z, 0); chair(x + 1.1, z, Math.PI); };
    table(0, 4.5); table(-4.6, 4.2); table(4.4, 4);
    for (const [x, tone] of [[-4.6, '#FF7352'], [4.4, '#2B3FE0']] as const) shape.rod(.035, .035, 2.5, '#F7F8FF', x, .1, x < 0 ? 4.2 : 4, 8).put(new THREE.ConeGeometry(1.75, .6, 8), tone, x, 2.75, x < 0 ? 4.2 : 4).rod(.02, .02, .2, '#F7F8FF', x, 3, x < 0 ? 4.2 : 4, 6);
    for (const [look, x, z, face] of [[1, -5.7, 4.2, 0], [2, -3.5, 4.2, Math.PI], [5, 3.3, 4, 0], [4, 5.5, 4, Math.PI]] as const) { const guest = seated(looks[look], { talk: .7, look: .1 }); guest.position.set(x, .14, z); guest.rotation.y = face; shape.freeze(guest); }
    for (const x of [-6.4, 6.4]) shape.rod(.035, .035, 3.3, '#3A4170', x, .1, 6.6, 8);
  });
  lit.within(place(places.cafe + 1.1, -15), shape => shape.box(3.4, 1.5, .08, '#fff', -3.6, 1, 2).box(3.4, 1.5, .08, '#fff', .6, 1, 2));
  solid.within(place(places.cafe + 1.1, -15), shape => { for (const x of [-3.6, .6]) { for (const bar of [-1.7, -.57, .57, 1.7]) shape.box(.09, 1.6, .16, '#FFF6EC', x + bar, .96, 2); shape.box(3.5, .09, .16, '#FFF6EC', x, 2.48, 2).box(3.6, .1, .3, '#FFF6EC', x, .92, 2.06).box(3.2, .2, .26, '#2F6E62', x, 1, 2.12, .04); for (let at = 0; at < 9; at++) shape.put(new THREE.IcosahedronGeometry(.13, 1), ['#E86A8A', '#4FA27E', '#FFC65C'][at % 3], x - 1.45 + at * .36, 1.28, 2.13); } });
  for (let at = 0; at <= 14; at++) { const x = -6.4 + at * 12.8 / 14, up = 3.35 - Math.sin(at / 14 * Math.PI) * .55; lamps.within(place(places.cafe + 1.1, -15), shape => shape.ball(.065, '#fff', x, up, 6.6, [1, 1, 1], 6)); const bulb = glow(.75, '#FFC878'); bulb.applyMatrix4(place(places.cafe + 1.1, -15).multiply(new THREE.Matrix4().makeTranslation(x, up, 6.6))); bulb.scale.setScalar(.75); cafeBulbs.push(bulb); root.add(bulb); }
  const cafeSign = new THREE.Mesh(new THREE.PlaneGeometry(4, .8), new THREE.MeshBasicMaterial({ map: sign('Café Lanterna', 600, 120, '#9A2E0E', null), transparent: true })); cafeSign.applyMatrix4(place(places.cafe + 1.1, -15 + 2.08, 3.62)); root.add(cafeSign);

  await pause();

  // Benches by the water
  for (const along of [places.bench + .55, places.bench + 11, places.bench - 9.5, 80]) solid.within(place(along, -7.85, .12), shape => { for (let slat = 0; slat < 3; slat++) shape.box(2.3, .05, .14, wood, 0, .44, -.12 + slat * .17, .02).box(2.3, .13, .05, wood, 0, .6 + slat * .17, -.27 - slat * .03, .02); for (const x of [-.95, .95]) shape.box(.07, .44, .46, '#3A4170', x, 0, .02).box(.07, .62, .06, '#3A4170', x, .4, -.31); });

  root.add(await solid.slices(12), await lit.slices(4, shine.windows, false), await dark.slices(4, new THREE.MeshLambertMaterial({ color: '#8FA6D8' }), false), lamps.mesh(shine.lamps, false));
  return { root, cabins, turning, glows, bulbs: cafeBulbs, pools, home: { door, screen: screen.material as THREE.MeshBasicMaterial } };
}

export function makeSea() {
  const root = new THREE.Group();
  const boats = [[40, 46], [150, 60], [192, 44], [290, 70]].map(([along, out], at) => { const boat = new THREE.Group(); boat.add(new Shape().box(4.4, .8, 1.5, at % 2 ? '#FF7352' : '#F7F8FF', 0, -.2, 0, .35).rod(.05, .05, 5.4, wood, .2, .4, 0, 8).put(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 4.4), new THREE.Vector2(-2.3, 0)]), { depth: .04, bevelEnabled: false }), '#FFFFFF', .05, 1.1, 0).put(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 3.6), new THREE.Vector2(1.7, 0)]), { depth: .04, bevelEnabled: false }), '#FFD0BC', .4, 1.1, 0).mesh()); spot(along, out, -.9, boat.position); boat.rotation.y = turnAt(along) + at; root.add(boat); return boat; });
  const puff = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: .35, vertexColors: false });
  const clouds = Array.from({ length: 11 }, (_unused, at) => { const chance = random(at + 5), shape = new Shape(); for (let part = 0; part < 5; part++) shape.put(new THREE.IcosahedronGeometry(2.4 + chance() * 2.4, 2), '#fff', (part - 2) * 3.1, chance() * 1.4, chance() * 2 - 1, [0, 0, 0], [1, .62, .9]); const cloud = shape.mesh(puff, false); cloud.position.setFromCylindricalCoords(at % 3 === 0 ? 30 : 95 + chance() * 60, at * 2.4, 30 + chance() * 16); root.add(cloud); return cloud; });
  const light = new Shape().put(new THREE.CylinderGeometry(4, 5.5, 2.4, 14), '#A79C93', 0, -.6, 0).rod(1, 1.5, 9, '#FFFFFF', 0, .5, 0, 20).rod(1.22, 1.36, 2, '#FF7352', 0, 3, 0, 20).rod(1.4, 1.4, .25, '#3A4170', 0, 9.5, 0, 20).rod(.1, 1.1, 1.1, '#FF7352', 0, 11.1, 0, 20).mesh();
  const beacon = glow(9, '#FFE2A8'), house = new THREE.Group(); beacon.position.y = 10.4; house.add(light, new Shape().rod(.7, .7, 1.4, '#fff', 0, 9.7, 0, 14).mesh(shine.lamps, false), beacon); spot(287, 37, -.5, house.position); root.add(house);
  return { root, boats, clouds, puff, beacon };
}
