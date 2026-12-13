import * as THREE from 'three';
import { drawn, during, mix, pause, random, rise, Shape, track } from './kit';
import { END } from './story';
import { friend as friendLook, hero as heroLook, looks, Person } from './person';
import { LOOP, makeBus, makeCar, makeSea, makeTown, places, RADIUS, shine, spot, turnAt } from './town';

// The day runs from 0 to END. Every position, pose and colour is worked out from that one number, so the story can be scrolled both ways.
export { END };
const FORWARD = 0, OUT = -Math.PI / 2, BACK = Math.PI, LANE = -2.5;

type Frame = { along: number; out: number; up: number; face: number; walk: number; step: number; aboard: boolean };
type Leg = { aboard?: boolean; keys: number[][] };

// Where a point beside a building or a bus lies on the street.
const beside = (along: number, out: number, x: number, z: number): [number, number] => { const far = RADIUS + out + z; return [along + Math.atan2(x, far) * RADIUS, Math.hypot(far, x) - RADIUS]; };
const at = (moment: number, along: number, out: number, x: number, z: number, up: number) => [moment, ...beside(along, out, x, z), up];
const atHome = (moment: number, x: number, z: number, up = .33, lap = 0) => at(moment, lap, -13, x, z, up);
const inMall = (moment: number, x: number, z: number) => at(moment, places.mall, -15.5, x, z, .13);
const atCafe = (moment: number, x: number, z: number) => at(moment, places.cafe + 1.1, -15, x, z, .13);
const atBench = (moment: number, x: number, z = .02) => at(moment, places.bench + .55, -7.85, x, z, .12);
const byBus = (moment: number, stop: number, z = -2.3, x = 3.31) => at(moment, stop, LANE, x, z, .12);

// Legs follow one another. A walk is measured once, so feet land where the ground is at any scroll speed.
function journey(legs: Leg[], faces: number[][]) {
  const paths = legs.map(leg => ({ from: leg.keys[0][0], aboard: !!leg.aboard, path: track(leg.keys) })), face = track(faces), STEP = .025, walked = [0];
  const legAt = (moment: number) => { let found = paths[0]; for (const leg of paths) if (moment >= leg.from) found = leg; return found; };
  const pace = (leg: typeof paths[number], moment: number, reach: number) => { const a = leg.path(moment - reach), b = leg.path(moment + reach), x = (b[0] - a[0]) * (leg.aboard ? 1 : 1 + a[1] / RADIUS); return [x / reach / 2, (b[1] - a[1]) / reach / 2]; };
  for (let index = 1; index <= END / STEP; index++) { const moment = index * STEP, [x, z] = pace(legAt(moment), moment, STEP / 2); walked.push(walked[index - 1] + Math.hypot(x, z) * STEP); }
  return (moment: number): Frame => {
    const leg = legAt(moment), [along, out, up] = leg.path(moment), [x, z] = pace(leg, moment, .22), walk = rise(Math.hypot(x, z), .12, .75);
    const spotAt = Math.min(walked.length - 1.001, Math.max(0, moment / STEP)), low = Math.floor(spotAt), still = face(moment)[0], going = Math.atan2(-z, x);
    const turn = Math.atan2(Math.sin(going - still), Math.cos(going - still));
    return { along, out, up, face: still + turn * walk, walk, step: mix(walked[low], walked[low + 1], spotAt - low) / 1.42, aboard: leg.aboard };
  };
}

const SEAT = [-.47, .78, .6], H = LOOP;
const board = (moment: number, seat = SEAT, from = -2.3): number[][] => [[moment, 3.31, from, .12], [moment + .5, 3.31, -1.75, .12], [moment + .9, 3.31, -1.1, .34], [moment + 1.4, 3.31, -.5, .6], [moment + 1.8, 2.9, -.02, .6], [moment + 3, seat[0] + .2, 0, .6], [moment + 3.7, ...seat]];
const alight = (moment: number): number[][] => [[moment, ...SEAT], [moment + .6, SEAT[0] + .3, 0, .6], [moment + 1.6, 2.9, -.02, .6], [moment + 2, 3.31, -.5, .6], [moment + 2.4, 3.31, -1.1, .34], [moment + 2.8, 3.31, -1.75, .12], [moment + 3.2, 3.31, -2.3, .12]];

const heroWay = journey([
  { keys: [atHome(0, -1.28, -.1), atHome(8.7, -1.28, -.1), atHome(9.5, -1.35, 1.15), atHome(10.7, 1.6, 1.5), atHome(11.4, 3.2, 1.9), atHome(11.9, 3.25, 2.9), atHome(12.5, 3.25, 4.2, .13), atHome(13.2, 3.6, 5.6, .12), [14.4, 7, -6.3, .12], [17.4, 13, -6, .12], byBus(19.2, places.firstStop), byBus(20.6, places.firstStop)] },
  { aboard: true, keys: [...board(20.6), [39.4, ...SEAT], ...alight(39.5).slice(1)] },
  { keys: [byBus(42.7, places.mallStop), [43.4, 123.4, -6.2, .12], inMall(45, -4.6, 8), inMall(45.9, -1.7, 5.2), inMall(46.4, -1.35, 3.6), inMall(46.9, .1, 3.4), inMall(53, .1, 3.4), inMall(53.5, 1.7, 3.5), inMall(54.1, 2.3, 5.6), inMall(55, 5, 8.6), [58, 154, -6.4, .12], atCafe(59, -2.6, 6.4), atCafe(59.6, -1.15, 5.15), atCafe(60.2, -1.08, 4.5), atCafe(69.6, -1.08, 4.5), atCafe(70.2, -1.1, 5.4), atCafe(70.9, 1, 7), [71.9, 168, -5.7, .12], [75.4, 184, -5.8, .12], atBench(76.4, -.75, .9), atBench(77, -.5), atBench(83, -.5), atBench(83.6, -.4, .8), [84.4, 192, -5.9, .12], byBus(86.4, places.lastStop), byBus(87.4, places.lastStop)] },
  { aboard: true, keys: [...board(87.4), [94.8, ...SEAT], ...alight(94.9).slice(1)] },
  { keys: [byBus(98.1, places.homeStop), [99.2, H - 4, -6.2, .12], atHome(100.4, 2.6, 6, .12, H), atHome(101, 3.2, 4.2, .13, H), atHome(101.5, 3.25, 2.9, .33, H), atHome(102, 3.1, 1.9, .33, H), atHome(102.7, 1.5, 1.5, .33, H), atHome(103.6, -1.35, 1.15, .33, H), atHome(104.2, -1.28, -.1, .33, H), atHome(END, -1.28, -.1, .33, H)] },
], [[0, FORWARD], [18, FORWARD], [19, OUT], [21, OUT], [23, FORWARD], [45, FORWARD], [46.5, OUT], [53, OUT], [58, FORWARD], [75, FORWARD], [76.4, OUT], [83, OUT], [84, FORWARD], [85.6, FORWARD], [86.2, OUT], [87.4, OUT], [90, FORWARD], [END, FORWARD]]);

const friendWay = journey([{ keys: [atCafe(0, 1.35, 5.3), atCafe(59.8, 1.35, 5.3), atCafe(60.5, 1.08, 4.5), atCafe(69.7, 1.08, 4.5), atCafe(70.3, 1.5, 5.4), atCafe(70.9, 2.2, 7.2), [71.9, 169.2, -7, .12], [75.2, 185.2, -7, .12], atBench(76.3, .6, .9), atBench(76.9, .5), atBench(83.1, .5), atBench(83.8, .6, .9), [84.8, 192.4, -6.9, .12], [86.6, 202.2, -6.4, .12], [END, 202.2, -6.4, .12]] }],
  [[0, BACK], [69, BACK], [74, FORWARD], [76.3, OUT], [84, OUT], [86.2, OUT * .55], [88, OUT * .55], [91, -.1], [END, -.1]]);

// Two people who are waiting at the park.
const riders = [{ look: 4, shift: 30.4, seat: [-1.67, .78, .6], x: 1.6 }, { look: 2, shift: 31.1, seat: [-.47, -.78, .6], x: .5 }].map(rider => ({ ...rider, way: journey([{ aboard: true, keys: [[0, rider.x, -4.4, .12], [rider.shift - 1, rider.x, -4.4, .12], ...board(rider.shift, rider.seat, -2.6)] }], [[0, OUT], [rider.shift + 2, OUT], [rider.shift + 3, FORWARD]]) }));

// One bus carries him all day and goes round the town in between.
const lap2 = places.lastStop + LOOP, lap2Home = places.homeStop + LOOP;
const busWay = track([[0, -70], [11, -62], [16, -16], [19.4, places.firstStop], [24.6, places.firstStop], [29.4, places.park], [34.4, places.park], [39, places.mallStop], [43, places.mallStop], [47, 150], [60, 300], [80, 492], [86, lap2], [91.4, lap2], [94.6, lap2Home], [104.8, lap2Home], [109, lap2Home + 50], [END, lap2Home + 100]]);
const doorsOpen = (moment: number) => during(moment, .5, [19.6, 24], [29.6, 34], [39.4, 42.8], [86.3, 91.1], [94.9, 98.2]);

// Moment, then the camera and what it looks at: along the street from him, out from the middle of the road, up. Then the lens.
const cameraWay = track([
  [0, 6, 104, 66, 0, -34, -4, 34], [3.4, 5, 44, 24, 1, -14, 1, 34], [6.6, 2.6, -1.4, 2.7, 1, -13, 1.5, 36], [8.4, 2.3, -5.6, 2, .95, -13, 1.25, 34], [10.6, 3, -2.6, 2.1, .8, -11.8, 1.3, 38], [13, 4.6, -.4, 2.1, .5, -7.6, 1.15, 38],
  [15.6, 6.6, -6, 1.9, 0, -5.8, 1.25, 38], [19, 6.4, -6.9, 2, 0, -4.2, 1.3, 40], [22, 8, -7, 2.2, 1, -3, 1.4, 40], [24.4, 11, -5, 4.6, 1, -2.6, 1.4, 40], [26.4, 7, 5.4, 5.4, .6, -3.4, 1.5, 40], [28.2, 4, 8.6, 3.2, .4, -4, 1.9, 38],
  [29.6, 8, 1, 6.4, 1, -4, 1.4, 40], [31, 9.6, -6.9, 2.5, 2.4, -3.6, 1.3, 40], [33, 8, -7, 2.2, 1.6, -2.8, 1.5, 38], [35, 2.15, -4.6, 1.98, .2, -1.8, 1.6, 42], [36, 1.95, -3.02, 1.95, -.1, -1.66, 1.6, 46], [38.6, 1.8, -2.95, 1.9, -.15, -1.62, 1.6, 45], [39.7, 2.15, -4.6, 2, .5, -2, 1.5, 42],
  [41, 7, -7.2, 2, 1.6, -3.4, 1.3, 40], [42.6, 6.6, -7, 2, .4, -4.6, 1.2, 40], [44.8, 5.6, -5, 2.3, .2, -8.6, 1.3, 42], [46.6, 2.2, -6.2, 1.9, .5, -12, 1.35, 38], [48.6, .9, -7.4, 1.75, .25, -12, 1.35, 33], [52.6, -.5, -7.7, 1.7, .1, -12, 1.35, 32], [54, 1, -4.6, 2, .5, -10.6, 1.25, 38], [56.4, 4, -.3, 2.1, .7, -7, 1.2, 40],
  [58.6, 3.4, -2, 2.2, 1.2, -9, 1.2, 38], [60.8, 2.6, -4.6, 1.95, 1.2, -10.5, 1.15, 36], [63.4, 1.3, -4.6, 1.8, 1.15, -10.5, 1.2, 37], [65.4, .9, -4.8, 1.75, 1.15, -10.5, 1.2, 36], [68.8, -.4, -5, 1.8, 1.3, -10.5, 1.15, 34], [70.6, 1.6, -.8, 2.1, 1, -8.4, 1.2, 38], [73, 5.4, -1.2, 2.2, .6, -6.2, 1.2, 38], [75.2, 6.4, -5, 2.4, .6, -5.6, 1.2, 40],
  [77.2, 4.4, -11.4, 2.5, .6, -4, 1.5, 42], [79, 1.7, -11.6, 1.95, .55, -2, 1.42, 40], [82, .1, -10.9, 1.75, .55, 0, 1.5, 40], [84, 3.6, -11, 2.2, 1, -4, 1.4, 42], [86.4, 7.6, -7.4, 2.1, 0, -4.6, 1.3, 40], [89, 9, -7, 2.3, 1, -3.4, 1.4, 40], [91, 12, -4, 5, 1.4, -2.8, 1.4, 40],
  [92.8, 5, 7.4, 3.6, .4, -3.6, 1.6, 38], [94.6, 9, 1, 6, 1, -4, 1.4, 40], [96.4, 10, -6.9, 2.3, 2, -3.6, 1.3, 40], [98.2, 8, -5.6, 2.1, .4, -5, 1.25, 40], [100.4, 5, -.6, 2.3, .6, -8, 1.25, 40], [102.4, 1.6, -3.6, 2.2, -.2, -12.4, 1.35, 38], [104.2, .8, -7.4, 1.9, .7, -13, 1.25, 38], [105.8, -1.35, -11.3, 1.78, .9, -13.1, 1.42, 38], [107.4, -1.2, -11.45, 1.76, .95, -13.1, 1.45, 35], [109.4, 2, 14, 9.5, 1, -14, 1.4, 36], [END, 6, 104, 66, 0, -34, -4, 34]]);

const colors = (keys: [number, ...string[]][]) => track(keys.map(([moment, ...list]) => [moment, ...list.flatMap(color => new THREE.Color(color).toArray())]));
// Top of the sky, the middle, the horizon, the sea, the sunlight, light from above, light from below.
const skyWay = colors([
  [0, '#7FB2F2', '#BFDDFB', '#FFE3D0', '#4FA3D8', '#FFE7CF', '#DCE9FF', '#F0D6C4'], [20, '#6FAAF0', '#B9DBFC', '#F4ECE6', '#4AA3DC', '#FFF1DF', '#DDEAFF', '#E8D6C8'], [44, '#5C9FF0', '#A9D3FC', '#E7F1FB', '#429FDD', '#FFF8EC', '#E2EDFF', '#E6DAD0'],
  [58, '#6C95E4', '#F2C9B6', '#FFD09A', '#5B8FC9', '#FFD9A6', '#D5DCF7', '#EBC7AE'], [68, '#5A6CC8', '#E79AA0', '#FFB071', '#6C78BE', '#FFB578', '#BFC0EA', '#E2AA98'], [78, '#36459E', '#C76C92', '#FF9560', '#5E5FA8', '#FF9A5E', '#9D9FD8', '#C98F92'],
  [85, '#1C2560', '#4F4588', '#B5627E', '#33397A', '#A98FD0', '#7A80C4', '#75638F'], [92, '#0D1238', '#1C2559', '#3A3C78', '#1A2253', '#8F9CE8', '#6670B8', '#4A4878'], [END, '#0A0E2E', '#161D4C', '#2E3470', '#151C48', '#93A0EC', '#666FB8', '#4A4878']]);
const strengthWay = track([[0, 1.9, 1.95], [44, 1.8, 1.85], [60, 2.1, 1.9], [70, 2.1, 1.9], [79, 1.9, 1.65], [82.6, 1.2, 1.55], [84.4, .08, 1.65], [87.5, .8, 1.5], [END, .85, 1.45]]);
// Where the light comes from, seen from him: along, out, up.
const sunWay = track([[0, -.75, .8, .62], [24, -.35, .8, .8], [46, .1, .85, .95], [58, .5, .8, .62], [70, .42, 1, .3], [79, .16, 1, .13], [83, .16, 1, .04], [86, -.3, .8, .7], [END, -.4, .8, .8]]);

const screenOf = (done: boolean) => drawn(688, 400, pen => {
  pen.fillStyle = '#10122A'; pen.fillRect(0, 0, 688, 400); pen.fillStyle = '#1B1E40'; pen.fillRect(0, 0, 150, 400);
  const tones = ['#9FB0FF', '#8FE3C0', '#D5D8F0', '#FF9B7C'], chance = random(done ? 3 : 8);
  for (let row = 0; row < 9; row++) { pen.fillStyle = '#3B4178'; pen.fillRect(22, 30 + row * 36, 60 + chance() * 46, 10); }
  if (done) for (let row = 0; row < 4; row++) { pen.fillStyle = '#23274F'; pen.fillRect(184, 36 + row * 86, 470, 66); pen.strokeStyle = '#8FE3C0'; pen.lineWidth = 8; pen.lineCap = 'round'; pen.beginPath(); pen.moveTo(208, 70 + row * 86); pen.lineTo(219, 81 + row * 86); pen.lineTo(238, 57 + row * 86); pen.stroke(); pen.fillStyle = '#D5D8F0'; pen.fillRect(264, 54 + row * 86, 180 + chance() * 150, 11); pen.fillStyle = '#555C96'; pen.fillRect(264, 75 + row * 86, 120 + chance() * 90, 8); }
  else for (let row = 0; row < 11; row++) { const left = 184 + Math.floor(chance() * 3) * 26; pen.fillStyle = tones[Math.floor(chance() * 4)]; pen.fillRect(left, 34 + row * 32, 60 + chance() * 130, 11); pen.fillStyle = tones[Math.floor(chance() * 3)]; pen.fillRect(left + 210, 34 + row * 32, 40 + chance() * 120, 11); }
});

export type Heads = { hero: [number, number]; friend: [number, number] };
export type Film = { aim(moment: number): void; jump(moment: number): void; shift(x: number, y: number): void; play(on: boolean): void; resize(): void; dispose(): void; still(moment: number): void; level(next?: number): number };

export async function makeFilm(canvas: HTMLCanvasElement, onFrame: (moment: number, heads: Heads) => void, sharp = 0): Promise<Film> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: sharp > 0, powerPreference: 'high-performance' });
  const small = Math.min(innerWidth, innerHeight) < 600;
  // Each step asks less of the graphics: fewer pixels, then shadows drawn every other frame, then smaller ones, then none.
  const fullest = sharp || Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75), levels = [[fullest, 1, 2048], [Math.min(fullest, 1.25), 1, 2048], [Math.min(fullest, 1), 2, 2048], [.8, 2, 1024], [.66, 2, 1024], [.55, 3, 1024], [.5, 0, 1024]];
  let level = small ? 1 : 0, ratio = levels[level][0], drawnFrames = 0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, .1, 900), fog = new THREE.Fog('#ffffff', 60, 320); scene.fog = fog;

  const hemisphere = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.shadow.mapSize.setScalar(levels[level][2]); sun.shadow.autoUpdate = false; sun.shadow.bias = -.0012; sun.shadow.normalBias = .05; sun.shadow.radius = 2.5; sun.shadow.camera.near = 1; sun.shadow.camera.far = 260;
  scene.add(hemisphere, sun, sun.target);

  const shades = { top: { value: new THREE.Color() }, middle: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sea: { value: new THREE.Color() }, light: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, time: { value: 0 }, night: { value: 0 }, day: { value: 1 }, eye: { value: camera.position } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 20), new THREE.ShaderMaterial({ uniforms: shades, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 way; uniform vec3 top, middle, low, light, sun; uniform float night, day;
      void main() { vec3 d = normalize(way); float h = max(0., d.y); vec3 c = mix(low, middle, smoothstep(0., .2, h)); c = mix(c, top, smoothstep(.12, .75, h));
        float near = max(0., dot(d, sun)); c += light * (pow(near, 14.) * .22 + pow(near, 260.) * .5) * day; c = mix(c, vec3(1., .95, .84), smoothstep(.99935, .9996, near) * day); c = mix(c, vec3(.96, .95, .9), smoothstep(.9997, .99982, near) * night); c += vec3(.3, .33, .5) * pow(near, 90.) * .35 * night;
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` })); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
  const water = new THREE.Mesh(new THREE.CircleGeometry(690, 72), new THREE.ShaderMaterial({ uniforms: shades, vertexShader: 'varying vec3 spot; void main() { vec4 p = modelMatrix * vec4(position, 1.); spot = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 spot; uniform vec3 sea, low, light, sun, eye; uniform float time, night, day;
      float wave(vec2 p) { return sin(p.x * .9 + time * .7 + sin(p.y * .7 + time * .4) * 1.4) * sin(p.y * 1.1 - time * .5 + sin(p.x * .5) * 1.2); }
      void main() { vec3 gaze = normalize(spot - eye); float away = distance(spot, eye), shore = length(spot.xz);
        float w = wave(spot.xz * .55) * .6 + wave(spot.zx * 1.7 + 4.) * .4; float fade = 1. - smoothstep(30., 170., away);
        vec3 c = sea + (w * .05 + smoothstep(.62, .8, w) * .16) * fade * mix(vec3(1.), light, .5); c = mix(c, vec3(1.), (1. - smoothstep(71.4, 74.5 + sin(time * .8) * .5, shore)) * .55 * (1. - night * .6));
        vec2 toSun = normalize(sun.xz), flat2 = normalize(gaze.xz); float path = pow(max(0., dot(toSun, flat2)), 90.) * smoothstep(8., 60., away); c += light * path * max(day, night) * (.25 + .75 * smoothstep(.05, .7, w + .3)) * mix(.75, .4, night) * (1. - smoothstep(.2, .7, sun.y) * .8);
        c = mix(c, low, smoothstep(120., 620., away)); gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` })); water.rotation.x = -Math.PI / 2; water.position.y = -1; scene.add(water);
  const chance = random(4), stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 700 }, () => new THREE.Vector3().setFromSphericalCoords(640, Math.acos(.06 + chance() * .94), chance() * 7).toArray()).flat(), 3)), new THREE.PointsMaterial({ color: '#E8ECFF', size: 2, sizeAttenuation: false, transparent: true, depthWrite: false, fog: false })); scene.add(stars);

  const town = await makeTown(), sea = makeSea(); scene.add(town.root, sea.root);
  const bus = makeBus('#FF7352', '12  Harbour', [6, 3, 0, 1, 5, 7], true); scene.add(bus.root); await pause();
  const traffic: { root: THREE.Object3D; wheels: THREE.Object3D[] }[] = []; for (let index = 0; index < 8; index++) { const item = index % 2 ? { root: makeCar(['#F7F8FF', '#FFC65C', '#59B7E8', '#E86A8A'][index >> 1]), wheels: [] } : makeBus(['#2B3FE0', '#2F9E86', '#FFC65C', '#7A6BEA'][index >> 1], ['4  Station', '9  Old Town', '21  Airport', '7  Campus'][index >> 1], [[0, 4], [2, 5, 7], [3, 1], [6, 0, 4]][index >> 1]); scene.add(item.root); traffic.push(item); await pause(); }
  const hero = new Person(heroLook), friend = new Person(friendLook, 2.2); scene.add(hero.root, friend.root);
  const boarding = riders.map(rider => { const person = new Person(looks[rider.look], rider.x * 3); scene.add(person.root); return { ...rider, person }; });
  await pause();
  const walkers = Array.from({ length: 13 }, (_unused, index) => { const person = new Person(looks[(index * 3 + 1) % 8], index * 1.7, false); person.root.visible = false; scene.add(person.root); return { person, start: index * LOOP / 13 + chance() * 9, out: index % 3 ? 5.3 + chance() * 1.1 : -7.4 + chance() * .3, way: index % 2 ? 1 : -1, speed: .95 + chance() * .35, carry: index % 4 === 1 ? 1 : 0 }; });
  await pause();
  const mallFolk = [[-3.4, .9, OUT, 0], [2.9, -.4, Math.PI * .8, 3], [9.2, 1, OUT, 6], [-9.2, 1, OUT, 4]].map(([x, z, turn, look], index) => { const person = new Person(looks[look], index * 3, false), [along, out] = beside(places.mall, -15.5, x, z); spot(along, out, .13, person.root.position); person.root.rotation.y = turnAt(along) + turn; scene.add(person.root); return person; });
  const screens = [screenOf(false), screenOf(true)], lampGlow = new THREE.Color(), dayGlass = new THREE.Color('#A9C0EE'), nightGlass = new THREE.Color('#FFD28A'), headlights = [.9, -.9].map(side => { const light = town.glows[0].clone(); light.material = (town.glows[0].material as THREE.SpriteMaterial).clone(); light.position.set(5.1, .8, side); light.scale.setScalar(1.6); bus.root.add(light); return light; });
  const parcel = new Shape().box(.2, .3, .1, '#FFC65C', 0, 0, 0, .012).put(new THREE.TorusGeometry(.055, .007, 6, 14, Math.PI), '#B57F1C', 0, .3, 0).mesh(); scene.add(parcel);
  // Two lamps are enough, since no more than two warm rooms are ever close by.
  const roomLight = new THREE.PointLight('#FFC27A', 0, 14, 1.2), streetLight = new THREE.PointLight('#FFC27A', 0, 14, 1.2), [homeAlong, homeOut] = beside(0, -13, .6, .6), [cafeAlong, cafeOut] = beside(places.cafe + 1.1, -15, 0, 5.6); scene.add(roomLight, streetLight);

  let width = 1, height = 1, moment = 0, aim = 0, live = 0, last = 0, frame = 0, playing = false, shiftX = 0, shiftY = 0, wantX = 0, wantY = 0, slow = 0, counted = 0;
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), head = new THREE.Vector3(), tint: number[] = [], cut: number[] = [];

  const stand = (person: Person, { along, out, up, face, aboard }: Frame) => {
    if (aboard) { person.root.position.set(along, up, out); bus.root.localToWorld(person.root.position); person.root.rotation.y = bus.root.rotation.y + face; }
    else { spot(along, out, up, person.root.position); person.root.rotation.y = turnAt(along) + face; }
  };
  const onScreen = (person: Person, sit: number): [number, number] => { head.copy(person.root.position); head.y += mix(1.95, 1.56, sit); head.project(camera); return [(head.x + 1) / 2 * width, (1 - head.y) / 2 * height]; };

  function draw(time: number) {
    const m = moment, night = rise(m, 80, 90), dusk = rise(m, 66, 84), go = live;
    // The bus, its doors and everyone aboard
    const busAlong = busWay(m)[0]; spot(busAlong, LANE, 0, bus.root.position); bus.root.rotation.y = turnAt(busAlong); bus.root.position.y = Math.sin(time * 9) * .004 * go;
    const open = doorsOpen(m); bus.doors.forEach((door, side) => { door.rotation.y = (side ? -1 : 1) * open * 1.5; });
    for (const wheel of bus.wheels) wheel.rotation.z = -busAlong / .46;
    bus.root.updateMatrixWorld();
    traffic.forEach((item, index) => { const along = index * LOOP / 8 + 9 - time * 6.2 - m * 1.1; spot(along, 2.05, Math.sin(time * 8 + index) * .004, item.root.position); item.root.rotation.y = turnAt(along) + Math.PI; for (const wheel of item.wheels) wheel.rotation.z = along / .46; });

    const me = heroWay(m), them = friendWay(m);
    stand(hero, me); stand(friend, them);
    const sit = Math.max(1 - rise(m, 8.5, 9.1), during(m, .6, [23.7, 40], [59.9, 69.9], [76.6, 83.4], [90.5, 95.4]), rise(m, 103.8, 104.4));
    const busy = { phone: during(m, .7, [34.4, 39.2], [50, 53.6], [62.6, 66.2], [78, 81.6], [91.8, 94.4]), call: during(m, .6, [47.4, 50.2]) };
    hero.pose({ time, step: me.step, walk: me.walk * go * (1 - sit), sit, ...busy, tap: during(m, .3, [36.2, 38], [50.6, 53.1], [64, 65.2], [79.4, 81]), type: Math.max(1 - rise(m, 7.6, 8.5), rise(m, 104.6, 105.4) * .85), carry: rise(m, 53, 53.3) * (1 - rise(m, 103.2, 103.8)) * (1 - sit * .9),
      reach: during(m, .4, [46.8, 47.5]), talk: Math.max(during(m, .5, [48, 50], [60.6, 62.4], [66.4, 69.4], [81.6, 83]), during(m, .8, [71, 75.8]) * .5), wave: during(m, .35, [59, 59.8]), look: during(m, .6, [72, 76]) * .6 + during(m, .5, [81.4, 83.2]) * .75 + during(m, .5, [86.6, 87.5]) * .8, nod: during(m, .4, [38.2, 39], [65.2, 66], [106, 107.4]) });
    parcel.visible = m > 59 && m < 84 && sit >= .4; if (parcel.visible) { parcel.position.set(-.1, 0, .42); hero.root.localToWorld(parcel.position); parcel.rotation.y = hero.root.rotation.y + .3; }
    const theirSeat = during(m, .6, [60.2, 70], [76.5, 83.5]);
    friend.root.visible = m > 52 && m < 96;
    friend.pose({ time, step: them.step, walk: them.walk * go * (1 - theirSeat), sit: theirSeat, talk: Math.max(during(m, .5, [62, 63.6], [64.6, 68]), during(m, .6, [71.4, 76], [80.8, 82.4]) * .7), wave: during(m, .4, [57.4, 59.6], [88.2, 92.4]), look: -during(m, .6, [72, 76]) * .5 - during(m, .6, [78.6, 83]) * .7, nod: during(m, .5, [66.4, 67.6], [82, 83]) });
    for (const { person, way, shift, seat } of boarding) { const step = way(m), seated = rise(m, shift + 3, shift + 3.6); person.root.visible = m > 24 && m < 58; if (!person.root.visible) continue; if (m < shift - 1) { const [along, out] = beside(places.park, LANE, step.along, step.out); spot(along, out, .12, person.root.position); person.root.rotation.y = turnAt(along) + OUT; } else stand(person, step); person.pose({ time, step: step.step, walk: step.walk * go * (1 - seated), sit: seated, look: seat[1] < 0 ? -.2 : .3 }); }
    for (const { person, start, out, way, speed, carry } of walkers) { const along = start + way * speed * time, gap = Math.abs(((along - me.along) % LOOP + LOOP * 1.5) % LOOP - LOOP / 2); person.root.visible = gap < 46; if (!person.root.visible) continue; spot(along, out, .12, person.root.position); person.root.rotation.y = turnAt(along) + (way > 0 ? 0 : Math.PI); person.pose({ time, step: speed * time / 1.4, walk: .92, carry }); }
    mallFolk.forEach((person, index) => { person.root.visible = m > 38 && m < 60; if (person.root.visible) person.pose({ time, reach: index < 2 ? during((time + index * 3) % 9, .8, [1, 5]) : 0, look: Math.sin(time * .5 + index) * .3 }); });

    // The camera
    cameraWay(m, cut);
    const along = me.aboard ? busAlong + me.along : me.along;
    spot(along + cut[0], cut[1], cut[2], eye); spot(along + cut[3], cut[4], cut[5], look);
    const narrow = Math.min(1.75, Math.max(1, 1.2 / (width / height))), sway = cut[2] < 9 ? 1 : 0;
    camera.position.copy(eye); camera.position.y += Math.sin(time * .7) * .012 * sway; camera.lookAt(look);
    camera.fov = 2 * Math.atan(Math.tan(cut[6] * Math.PI / 360) * narrow) * 180 / Math.PI; camera.aspect = width / height; camera.near = Math.min(2, Math.max(.08, (cut[2] - 3) * .06)); camera.far = 1500;
    camera.setViewOffset(width, height, shiftX * width, shiftY * height, width, height); camera.updateMatrixWorld();

    // Light
    skyWay(m, tint); [shades.top, shades.middle, shades.low, shades.sea, shades.light].forEach((shade, index) => shade.value.fromArray(tint, index * 3));
    sun.color.fromArray(tint, 12); hemisphere.color.fromArray(tint, 15); hemisphere.groundColor.fromArray(tint, 18); [sun.intensity, hemisphere.intensity] = strengthWay(m);
    const [sa, so, sy] = sunWay(m), anchor = spot(along + cut[3], Math.max(-40, cut[4] + 2), 0, sun.target.position), angle = (along + 4) / RADIUS, reach = mix(17, 78, rise(cut[2], 5, 50));
    shades.sun.value.set(so * Math.cos(angle) - sa * Math.sin(angle), sy, -so * Math.sin(angle) - sa * Math.cos(angle)).normalize();
    head.copy(shades.sun.value); head.y = Math.max(head.y, .2); sun.position.copy(anchor).addScaledVector(head.normalize(), 120); sun.target.updateMatrixWorld();
    const box = sun.shadow.camera; if (Math.abs(box.right - reach) > .01) { box.left = box.bottom = -reach; box.right = box.top = reach; box.updateProjectionMatrix(); }
    fog.color.copy(shades.low.value).lerp(shades.middle.value, .3); fog.near = 45 + cut[2] * 2.2; fog.far = 260 + cut[2] * 6;
    sky.position.copy(camera.position); stars.position.copy(camera.position); (stars.material as THREE.PointsMaterial).opacity = night; stars.visible = night > .01; shades.time.value = time; shades.night.value = rise(m, 86, 88.5); shades.day.value = 1 - rise(m, 81.8, 83.2);

    // Evening: windows, lamps and the lights inside
    lampGlow.copy(dayGlass).lerp(nightGlass, rise(m, 55, 74)); shine.view.color.copy(shades.middle.value); shine.windows.color.copy(lampGlow); shine.bus.color.set('#F3F1EC').lerp(nightGlass, dusk * .6);
    for (const light of town.glows) light.material.opacity = dusk * .75; for (const light of town.bulbs) light.material.opacity = .35 + dusk * .6;
    for (const pool of town.pools.children) ((pool as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = night * .34; town.pools.visible = night > .01;
    for (const light of headlights) light.material.opacity = .2 + dusk * .7;
    if (m > 25 && m < 72) { spot(places.mall, -13, 3.7, roomLight.position); roomLight.intensity = 5; } else { spot(homeAlong, homeOut, 2.7, roomLight.position); roomLight.intensity = 3 + night * 13; }
    if (m < 79) { spot(cafeAlong, cafeOut, 3, streetLight.position); streetLight.intensity = rise(m, 56, 70) * 14 * (1 - rise(m, 76, 79)); } else { bus.root.localToWorld(streetLight.position.set(0, 2.4, 0)); streetLight.intensity = rise(m, 79, 84) * 9; }
    town.home.door.rotation.y = during(m, .8, [10.6, 13], [100.6, 102.8]) * 1.7;
    const screen = screens[m > 50 ? 1 : 0]; if (town.home.screen.map !== screen) { town.home.screen.map = screen; town.home.screen.needsUpdate = true; }
    sea.puff.color.copy(shades.middle.value).lerp(sun.color, .55); sea.puff.emissive.copy(sea.puff.color).multiplyScalar(1 - night * .75); sea.beacon.material.opacity = .25 + dusk * .7;

    // Things that never stop moving
    town.turning.rotation.z = time * .12; for (const cabin of town.cabins) cabin.rotation.z = -time * .12;
    sea.clouds.forEach((cloud, index) => { const radius = Math.hypot(cloud.position.x, cloud.position.z), turn = index * 2.4 + time * .006; cloud.position.x = Math.sin(turn) * radius; cloud.position.z = Math.cos(turn) * radius; cloud.scale.setScalar(Math.max(.001, 1 - rise(m, 62, 72))); });
    sea.boats.forEach((boat, index) => { boat.rotation.z = Math.sin(time * .8 + index) * .05; boat.position.y = -.9 + Math.sin(time * .6 + index * 2) * .08; });
    if (levels[level][1] && drawnFrames++ % levels[level][1] === 0) sun.shadow.needsUpdate = true;
    renderer.render(scene, camera);
    onFrame(m, { hero: onScreen(hero, sit), friend: onScreen(friend, theirSeat) });
  }

  function tick(now: number) {
    if (!playing) return;
    frame = requestAnimationFrame(tick);
    const gap = Math.min(.1, (now - last) / 1000 || .016), before = moment; last = now;
    moment += (aim - moment) * (1 - Math.exp(-gap * 5.5)); if (Math.abs(aim - moment) < .0005) moment = aim;
    live = mix(live, rise(Math.abs(moment - before) / gap, .03, .5), 1 - Math.exp(-gap * 7));
    shiftX = mix(shiftX, wantX, 1 - Math.exp(-gap * 4)); shiftY = mix(shiftY, wantY, 1 - Math.exp(-gap * 4));
    draw(now / 1000);
    slow += gap; if (++counted === 30) { if (slow / 30 > .027) ease(level + 1); slow = counted = 0; }
  }
  function ease(next: number) {
    if (next >= levels.length || next === level) return;
    level = next; ratio = levels[level][0]; sun.castShadow = levels[level][1] > 0;
    if (sun.shadow.mapSize.x !== levels[level][2]) { sun.shadow.mapSize.setScalar(levels[level][2]); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    resize();
  }
  // Draws a few busy moments out of sight first, which prepares every material and shows how fast this device is.
  async function rehearse() {
    const gl = renderer.getContext(), pixel = new Uint8Array(4), wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel), before = moment;
    const best = level; ease(4); live = 1;
    for (const stop of [0, 49, 64, 93]) { moment = stop; draw(5); wait(); await pause(); }
    const time = async () => { let spent = 0; for (const stop of [28, 64]) { const start = performance.now(); moment = stop; draw(5); draw(5); wait(); spent += performance.now() - start; await pause(); } return spent / 4; };
    let cost = await time();
    if (cost > 130) { renderer.dispose(); throw new Error('Too slow for 3D'); }
    while (level > best && cost < 12) { ease(level - 1); cost = await time(); }
    while (level < levels.length - 2 && cost > 22) { ease(level + 1); cost = await time(); }
    moment = before; live = 0;
  }
  function resize() { width = canvas.clientWidth || 1; height = canvas.clientHeight || 1; renderer.setPixelRatio(ratio); renderer.setSize(width, height, false); }
  resize(); await renderer.compileAsync(scene, camera); if (!sharp) await rehearse();
  return {
    aim(next) { aim = next; }, jump(next) { aim = moment = next; }, shift(x, y) { wantX = x; wantY = y; }, resize,
    play(on) { if (on === playing) return; playing = on; cancelAnimationFrame(frame); if (on) { last = performance.now(); slow = counted = 0; frame = requestAnimationFrame(tick); } },
    level(next) { if (next !== undefined) ease(next); return level; },
    still(next) { aim = moment = next; live = 1; shiftX = wantX; shiftY = wantY; draw(next * .9 + 5); },
    dispose() { playing = false; cancelAnimationFrame(frame); scene.traverse(item => { if (item instanceof THREE.Mesh) item.geometry.dispose(); }); renderer.dispose(); },
  };
}
