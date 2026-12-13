// Draws the still pictures of the landing page. Run `npm run pictures` after changing the town or its people.
import '@fontsource-variable/geist';
import * as THREE from 'three';
import { makeFilm } from '../../src/landing/day/film';
import { Shape } from '../../src/landing/day/kit';
import { Person, type Look } from '../../src/landing/day/person';

const wood = '#C98A5E';
// Draws at twice the size and scales down, which gives clean edges.
function shoot(scene: THREE.Scene, camera: THREE.Camera, width: number, height: number, type: string, quality: number) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.setPixelRatio(1); renderer.setSize(width * 2, height * 2, false); renderer.render(scene, camera);
  return shrink(renderer.domElement, width, height, type, quality);
}
function shrink(from: HTMLCanvasElement, width: number, height: number, type: string, quality: number) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const pen = canvas.getContext('2d')!; pen.imageSmoothingQuality = 'high'; pen.drawImage(from, 0, 0, width, height);
  return canvas.toDataURL(type, quality);
}
const leaf = (length: number, width: number) => { const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.quadraticCurveTo(width, length * .45, 0, length); shape.quadraticCurveTo(-width, length * .45, 0, 0); const leafShape = new THREE.ExtrudeGeometry(shape, { depth: .004, bevelEnabled: false, curveSegments: 10 }), at = leafShape.getAttribute('position'); for (let i = 0; i < at.count; i++) at.setZ(i, at.getZ(i) + (at.getY(i) / length) ** 2 * length * .45); leafShape.computeVertexNormals(); return leafShape; };
function plant(shape: Shape, x: number, z: number, size: number, pot: string) {
  shape.within(new THREE.Matrix4().makeScale(size, size, size).setPosition(x, 0, z), item => {
    item.rod(.1, .075, .15, pot, 0, 0, 0, 40).rod(.108, .108, .03, pot, 0, .135, 0, 40).rod(.09, .09, .01, '#4A3328', 0, .156, 0, 30);
    for (let index = 0; index < 15; index++) { const turn = index * 2.4, ring = index / 15; item.put(leaf(.3 + (index % 4) * .035, .062), ['#2F8B6B', '#3FA37E', '#277558', '#55B58E'][index % 4], Math.cos(turn) * .02, .15, Math.sin(turn) * .02, [.16 + ring * .85, turn, 0].map(Number) as [number, number, number]); }
  });
}

// The desk the demo stands on, seen straight from the front so that the page can put its own screen on the stand.
// One metre is `METRE` pixels, the middle of the monitor is at x 0 and the top of the desk at y 0.
export const DESK = { left: -1.85, right: 2.75, top: .78, bottom: -.36, metre: 700 };
function desk(night: boolean) {
  const scene = new THREE.Scene(), solid = new Shape(), glow = new Shape();
  solid.box(9, .05, .92, wood, .4, -.05, .02, .012).box(9, .16, .03, '#A86E47', .4, -.21, .4).box(9, .2, .02, '#8E5A38', .4, -.42, .36);
  // Stand, keyboard, mouse and mat
  solid.box(.34, .016, .2, '#1B1E3A', 0, 0, -.12, .008).box(.09, .3, .03, '#23274A', 0, 0, -.17, .008);
  solid.box(.86, .006, .3, '#2438C9', .03, 0, .24, .003).box(.5, .016, .15, '#F1F2FB', -.08, .006, .23, .007);
  for (let row = 0; row < 4; row++) for (let key = 0; key < 13; key++) if (!(row === 3 && key > 3 && key < 9)) solid.box(.031, .009, .027, row === 0 && key === 0 ? '#FF7352' : '#FFFFFF', -.302 + key * .037, .021, .176 + row * .034, .003);
  solid.box(.18, .009, .027, '#FFFFFF', -.08, .021, .278, .003).ball(.036, '#F1F2FB', .33, .012, .24, [.85, .5, 1.35], 24).box(.004, .006, .03, '#FF7352', .33, .027, .215, .002);
  // Mug with a handle, books, plants, lamp, headphones
  solid.rod(.046, .042, .1, '#FF7352', -.84, 0, .14, 40).rod(.039, .039, .004, '#4A2A1C', -.84, .0975, .14, 30).put(new THREE.TorusGeometry(.027, .008, 12, 26), '#FF7352', -.79, .052, .14);
  plant(solid, -1.2, -.1, 1.2, '#F1F2FB'); plant(solid, 2.3, -.05, 1.3, '#FF7352');
  const spines = ['#FFC65C', '#F1F2FB', '#FF7352', '#8FB4FF', '#2F9E86'];
  spines.forEach((color, at) => solid.box(.34 - at * .018, .034, .23, color, -1.58 + (at % 2) * .02, at * .035, -.06, .004, at * .05 - .08));
  solid.rod(.09, .1, .018, '#F1F2FB', 1.72, 0, -.1, 40).rod(.009, .009, .42, '#F1F2FB', 1.72, .01, -.1, 14).ball(.018, '#FF7352', 1.72, .43, -.1).put(new THREE.CylinderGeometry(.008, .008, .34, 14), '#F1F2FB', 1.6, .53, -.1, [0, 0, .95]).put(new THREE.CylinderGeometry(.04, .105, .12, 40, 1, true), '#FF7352', 1.45, .6, -.1, [0, 0, -.35]).put(new THREE.CylinderGeometry(.03, .04, .04, 30), '#FF7352', 1.477, .672, -.1, [0, 0, -.35]);
  glow.ball(.045, '#fff', 1.435, .565, -.1, [1, .8, 1], 20);
  // A low rest for the phone
  solid.box(.36, .03, .16, '#F1F2FB', 1.06, 0, .02, .014).box(.36, .035, .02, '#DADDF2', 1.06, .02, .085, .008);
  solid.box(.1, .004, .1, '#FFC65C', .62, 0, .22, .001, .2).box(.1, .004, .1, '#FFE9A8', .625, .004, .216, .001, .05);
  const body = solid.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), lit = glow.mesh(new THREE.MeshBasicMaterial({ color: night ? '#FFF0CC' : '#FFF8EA' }), false);
  const screen = new THREE.Mesh(new THREE.BoxGeometry(1.24, .62, .03)); screen.position.set(0, .42, -.13); screen.castShadow = true; screen.material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(12, 4), new THREE.ShadowMaterial({ color: '#0A1170', opacity: night ? .5 : .32 })); wall.position.set(0, 1.4, -.5); wall.receiveShadow = true;
  const sun = new THREE.DirectionalLight(night ? '#8FA0FF' : '#FFF1E0', night ? .7 : 2.1); sun.position.set(-2.6, 3.4, 3.6); sun.target.position.set(.4, 0, 0); sun.castShadow = true; sun.shadow.mapSize.setScalar(4096); Object.assign(sun.shadow.camera, { left: -3.6, right: 3.6, top: 2.4, bottom: -2.4, near: .1, far: 12 }); sun.shadow.radius = 5; sun.shadow.normalBias = .006; sun.shadow.bias = -.0006;
  const bulb = new THREE.PointLight('#FFB765', night ? 2.6 : .5, 3.2, 1.6); bulb.position.set(1.42, .5, .05); const face = new THREE.PointLight('#AFC0FF', night ? 1.1 : .25, 1.6, 1.5); face.position.set(0, .35, .35);
  scene.add(body, lit, screen, wall, sun, sun.target, bulb, face, new THREE.HemisphereLight(night ? '#7F8CF0' : '#E6ECFF', night ? '#3A2F66' : '#C79A86', night ? .95 : 1.75));
  // No tilt, only a shifted lens: the screen stays a true rectangle while the top of the desk is visible.
  const high = .82, back = 4.2, near = .1, k = near / (back + .13), camera = new THREE.PerspectiveCamera(); camera.position.set(0, high, back);
  camera.projectionMatrix.makePerspective(DESK.left * k, DESK.right * k, (DESK.top - high) * k, (DESK.bottom - high) * k, near, 30); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); camera.updateMatrixWorld();
  return shoot(scene, camera, Math.round((DESK.right - DESK.left) * DESK.metre), Math.round((DESK.top - DESK.bottom) * DESK.metre), 'image/webp', .86);
}

// Someone at work, until there is a photograph.
function portrait() {
  const scene = new THREE.Scene(), solid = new Shape(), look: Look = { skin: '#7A4630', hair: '#17100F', top: '#F4F1EA', legs: '#26304A', shoes: '#fff', style: 'short' }; scene.background = new THREE.Color('#2B3FE0');
  const person = new Person(look); person.pose({ time: 1.2, sit: 1, type: 1, look: -.5 }); person.root.rotation.y = -.62; scene.add(person.root);
  solid.within(new THREE.Matrix4().makeRotationY(-.62), item => { item.box(1.1, .045, 1.9, wood, .72, .7, 0, .015).box(.28, .014, .36, '#C9CFEA', .5, .745, 0, .006).box(.012, .25, .36, '#C9CFEA', .655, .75, 0, .006, 0).rod(.042, .038, .1, '#FF7352', .42, .745, .42, 30).box(.1, .7, .5, '#FF7352', -.26, .5, 0, .05).box(.46, .08, .48, '#FF7352', 0, .4, 0, .03); });
  solid.within(new THREE.Matrix4().makeTranslation(.95, .74, -.75), item => plant(item, 0, 0, 1.15, '#FFC65C'));
  solid.box(6, 4, .1, '#2B3FE0', 0, -.6, -1.5); for (const [x, color] of [[-1.0, '#FFC65C'], [-.93, '#FF7352'], [-.86, '#F1F2FB'], [-.79, '#8FB4FF'], [-.72, '#2F9E86']] as const) solid.box(.055, .26, .2, color, x, 1.56, -1.3, .006); solid.box(.9, .03, .26, wood, -.75, 1.53, -1.32, .008);
  scene.add(solid.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  const sun = new THREE.DirectionalLight('#FFE9D2', 2.4); sun.position.set(-1.8, 3.2, 2.6); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2.4, bottom: -1 }); sun.shadow.normalBias = .01; sun.shadow.radius = 4; scene.add(sun, new THREE.HemisphereLight('#DCE4FF', '#D79C86', 1.7));
  const camera = new THREE.PerspectiveCamera(24, 5 / 6, .1, 30); camera.position.set(.5, 1.4, 3.1); camera.lookAt(.17, 1.0, 0);
  return shoot(scene, camera, 800, 960, 'image/webp', .86);
}

// Scenes from the story. `x` and `y` move the picture sideways and up, as parts of its size.
const stills: Record<string, [moment: number, width: number, height: number, x: number, y: number]> = {
  'day/0': [0, 1600, 1000, 0, 0], 'day/1': [7.6, 960, 640, 0, 0], 'day/2': [18.6, 960, 640, 0, 0], 'day/3': [36.8, 960, 640, 0, 0], 'day/4': [49.4, 960, 640, 0, 0], 'day/5': [64.2, 960, 640, 0, 0], 'day/6': [80.2, 960, 640, 0, 0], 'day/7': [92.8, 960, 640, 0, 0], 'day/8': [106.6, 960, 640, 0, 0],
  'scene/bus': [37, 1280, 1400, .34, 0], 'scene/cafe': [61.4, 1280, 1400, .1, .04], 'scene/sea': [79.6, 1280, 1400, .04, 0], 'scene/evening': [81.4, 2400, 1150, .13, -.2], share: [1.4, 1200, 630, -.16, 0],
};
async function still(name: string) {
  const [moment, width, height, x, y] = stills[name], canvas = document.createElement('canvas'); canvas.style.cssText = `position:fixed;left:0;top:0;width:${width}px;height:${height}px`; document.body.append(canvas);
  await document.fonts.load('600 20px "Geist Variable"');
  const film = await makeFilm(canvas, () => undefined, 2); film.shift(x, y); film.still(moment); film.still(moment);
  const picture = shrink(canvas, width, height, 'image/webp', .84); film.dispose(); canvas.remove(); return picture;
}
export const names = [...Object.keys(stills), 'scene/desk', 'scene/desk-night', 'scene/developer'];
export const draw = async (name: string) => name === 'scene/desk' ? desk(false) : name === 'scene/desk-night' ? desk(true) : name === 'scene/developer' ? portrait() : still(name);
Object.assign(window, { pictures: { names, draw } });
