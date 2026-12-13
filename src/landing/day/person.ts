import * as THREE from 'three';
import { mix, Shape } from './kit';

export type Look = { skin: string; hair: string; top: string; legs: string; shoes: string; style: 'short' | 'long' | 'bun' | 'afro'; size?: number };
// Weights from 0 to 1 that blend into each other. `step` counts strides.
export type Pose = { time: number; step?: number; walk?: number; sit?: number; type?: number; phone?: number; tap?: number; call?: number; talk?: number; wave?: number; reach?: number; carry?: number; look?: number; nod?: number };

type Limb = { upper: THREE.Group; lower: THREE.Group };
// People close to the camera are rounder than the ones behind a bus window.
let fine = true;
const tube = (radius: number, length: number) => new THREE.CapsuleGeometry(radius, length, fine ? 4 : 2, fine ? 12 : 7);
const HIP = .92, THIGH = .43, ARM = .29;

// Faces +X, with joints at the hips, knees, shoulders, elbows and neck.
export class Person {
  root = new THREE.Group();
  phone = new THREE.Group();
  bag: THREE.Mesh;
  private body = new THREE.Group(); private torso = new THREE.Group(); private head = new THREE.Group();
  private arms: Limb[]; private legs: Limb[];
  private offset: number;

  constructor(look: Look, offset = 0, close = true) {
    this.offset = offset; fine = close;
    this.root.scale.setScalar(look.size ?? 1);
    this.root.add(this.body); this.body.position.y = HIP;
    this.body.add(new Shape().put(tube(.145, .1), look.legs, 0, .02, 0, [0, 0, 0], [.86, .9, 1.16]).mesh(), this.torso);
    this.torso.position.y = .08;
    const dark = new THREE.Color(look.top).multiplyScalar(.8);
    this.torso.add(new Shape().put(tube(.165, .24), look.top, 0, .25, 0, [0, 0, 0], [.78, 1, 1.18])
      .put(new THREE.CylinderGeometry(.135, .15, .07, fine ? 16 : 8), dark, 0, .035, 0, [0, 0, 0], [.92, 1, 1.22])
      .put(new THREE.TorusGeometry(.066, .026, fine ? 6 : 4, fine ? 16 : 8), dark, .012, .505, 0, [Math.PI / 2, -.16, 0]).rod(.052, .06, .13, look.skin, 0, .49, 0).mesh(), this.head);
    this.head.position.y = .6; this.head.add(face(look));
    this.arms = [-1, 1].map(side => limb(this.torso, [0, .43, side * .212], ARM,
      new Shape().put(tube(.056, ARM - .04), look.top, 0, -ARM / 2, 0).ball(.07, look.top, 0, 0, 0),
      new Shape().put(tube(.047, ARM - .1), look.top, 0, -ARM / 2 + .02, 0).put(tube(.04, .05), look.skin, .004, -ARM - .015, 0).put(tube(.014, .03), look.skin, .036, -ARM + .005, 0, [0, 0, .5])));
    this.legs = [-1, 1].map(side => limb(this.body, [0, -.02, side * .088], THIGH,
      new Shape().put(tube(.083, THIGH - .1), look.legs, 0, -THIGH / 2, 0),
      new Shape().put(tube(.064, THIGH - .15), look.legs, 0, -THIGH / 2 + .01, 0).box(.25, .09, .105, look.shoes, .045, -THIGH - .035, 0, .042).box(.255, .025, .11, '#ffffff', .045, -THIGH - .042, 0)));
    // The phone sits in the right hand. Its screen glows, so it can be found in every scene.
    this.arms[1].lower.add(this.phone); this.phone.position.set(.035, -ARM - .06, -.01);
    this.phone.add(new Shape().box(.022, .165, .082, '#FF7352', 0, -.08, 0, .01).mesh(), new THREE.Mesh(new THREE.PlaneGeometry(.07, .145), new THREE.MeshBasicMaterial({ color: '#DCE6FF' })));
    this.phone.children[1].position.set(.0125, .002, 0); this.phone.children[1].rotation.y = Math.PI / 2;
    this.bag = new Shape().box(.2, .3, .1, '#FFC65C', 0, -.46, 0, .012).put(new THREE.TorusGeometry(.055, .007, 6, 14, Math.PI), '#B57F1C', 0, -.16, 0).mesh();
    this.arms[0].lower.add(this.bag); this.bag.position.set(.01, -ARM + .13, 0); this.bag.visible = false;
  }

  pose({ time, step = 0, walk = 0, sit = 0, type = 0, phone = 0, tap = 0, call = 0, talk = 0, wave = 0, reach = 0, carry = 0, look = 0, nod = 0 }: Pose) {
    const beat = step * Math.PI * 2, t = time + this.offset, breath = Math.sin(t * 1.7) * .012;
    const still = 1 - walk;
    this.body.position.y = mix(HIP + walk * (.018 * Math.cos(beat * 2) - .012), .53, sit);
    this.body.rotation.y = walk * Math.sin(beat) * .07;
    this.torso.rotation.set(walk * Math.cos(beat) * .025, -walk * Math.sin(beat) * .16 + talk * Math.sin(t * .9) * .05, -walk * .05 + sit * .02 - type * .1 - phone * .03 + breath);
    for (const side of [0, 1]) {
      const swing = Math.sin(beat + side * Math.PI), leg = this.legs[side], arm = this.arms[side], sideways = side ? -1 : 1;
      leg.upper.rotation.set(sideways * sit * .04, 0, mix(walk * (swing * .52 + .06), Math.PI / 2 - .06, sit));
      // The knee bends while the foot travels forward and straightens as it lands.
      leg.lower.rotation.z = mix(-walk * (.12 + .95 * Math.max(0, Math.cos(beat + side * Math.PI)) ** 1.6), -Math.PI / 2 + .08, sit);
      let shoulder = mix(-walk * swing * .5 + still * .04, .42, sit), elbow = mix(.14 + walk * .3 + walk * Math.max(0, -swing) * .25, .95, sit), out = sideways * .07, twist = 0;
      const to = (weight: number, s: number, e: number, o: number, w = 0) => { shoulder = mix(shoulder, s, weight); elbow = mix(elbow, e, weight); out = mix(out, o, weight); twist = mix(twist, w, weight); };
      to(type, .62 + Math.sin(t * 11 + side * 2) * .02, 1.05 + Math.sin(t * 17 + side * 1.3) * .05, sideways * -.1);
      if (side === 0) {
        to(carry, .03 - walk * swing * .12, .1, .1);
        to(talk * (1 - phone), .62 + Math.sin(t * 2.1) * .2, 1.35 + Math.sin(t * 2.9 + 1) * .34, .12 + Math.sin(t * 1.4) * .1, -.3);
        to(tap, .62, 1.6 + Math.sin(t * 7) * .07, -.06, -.5);
        to(reach, 1.32 + Math.sin(t * 1.3) * .08, .3 + Math.sin(t * 1.1) * .12, .02);
        to(wave, 2.85, .35, .3 + Math.sin(t * 7) * .28);
      } else {
        to(talk * .6 * (1 - phone), .5 + Math.sin(t * 1.7 + 2) * .16, 1.2 + Math.sin(t * 2.3) * .25, -.12, .25);
        to(phone, .55, 1.62, -.04, .3);
        to(call, 1.42, 2.5, -.72, -.05);
      }
      arm.upper.rotation.set(out, twist, shoulder, 'YXZ'); arm.lower.rotation.z = elbow;
    }
    this.head.rotation.set(talk * Math.sin(t * 1.3) * .06 + call * .12, look * (1 - phone * .8) + Math.sin(t * .6) * .04 * still, -phone * .42 - type * .1 + talk * Math.sin(t * 2.7) * .05 + nod * Math.sin(t * 6) * .1 + .03);
    this.phone.visible = phone + call > .04; this.bag.visible = carry > .05 && sit < .4;
  }
}

function limb(parent: THREE.Group, [x, y, z]: number[], length: number, top: Shape, bottom: Shape): Limb {
  const upper = new THREE.Group(), lower = new THREE.Group();
  upper.position.set(x, y, z); upper.add(top.mesh(), lower); lower.position.y = -length; lower.add(bottom.mesh()); parent.add(upper);
  return { upper, lower };
}

function face({ skin, hair, style }: Look) {
  const shape = new Shape(), shade = new THREE.Color(skin).multiplyScalar(.82);
  shape.ball(.138, skin, 0, .075, 0, [1, 1.16, .93], fine ? 20 : 10).ball(.1, skin, .03, .012, 0, [1, .82, .9], fine ? 14 : 8);
  for (const side of [-1, 1]) shape.ball(.028, skin, -.005, .065, side * .128, [.7, 1.1, .5], 8).ball(.0155, '#1B1420', .128, .085, side * .046, [.6, 1.25, 1], fine ? 10 : 6)
    .ball(.005, '#ffffff', .1375, .092, side * .046 + .004, [1, 1, 1], 6).put(tube(.0058, .03), hair, .13, .123, side * .047, [Math.PI / 2 + side * .14, 0, 0]);
  shape.ball(.02, shade, .139, .058, 0, [1, .9, .85], 8).put(new THREE.TorusGeometry(.031, .0052, 5, 14, Math.PI * .64), '#5E1F22', .1275, .036, 0, [0, Math.PI / 2, Math.PI * 1.18]);
  const cap = new THREE.SphereGeometry(.15, fine ? 20 : 10, fine ? 10 : 5, 0, Math.PI * 2, 0, Math.PI * .5);
  if (style === 'afro') shape.ball(.2, hair, -.045, .15, 0, [1, .95, 1.06], fine ? 18 : 10);
  else shape.put(cap, hair, -.012, .098, 0, [0, 0, .3], [1.02, 1.08, .97]).ball(.135, hair, -.036, .075, 0, [.95, 1, .95], fine ? 16 : 8);
  if (style === 'long') shape.put(tube(.1, .17), hair, -.075, -.02, 0, [0, 0, -.06], [.62, 1, 1.22]);
  if (style === 'bun') shape.ball(.07, hair, -.125, .2, 0);
  return shape.mesh();
}

export const looks: Look[] = [
  { skin: '#F0C3A0', hair: '#6B3F24', top: '#2F9E86', legs: '#33415F', shoes: '#E9E6F2', style: 'long' }, { skin: '#6B3A28', hair: '#17110F', top: '#FFB454', legs: '#26304A', shoes: '#FF7352', style: 'short' },
  { skin: '#E3A77C', hair: '#1E1A22', top: '#E86A8A', legs: '#EDE7DA', shoes: '#34304A', style: 'bun' }, { skin: '#A8663F', hair: '#211714', top: '#F4F1EA', legs: '#56688F', shoes: '#26203A', style: 'afro' },
  { skin: '#F3CDB0', hair: '#C7843C', top: '#7A6BEA', legs: '#2A2F45', shoes: '#ffffff', style: 'short' }, { skin: '#7F4830', hair: '#1A1312', top: '#59B7E8', legs: '#4A3A55', shoes: '#F2D06B', style: 'bun' },
  { skin: '#EBBB92', hair: '#A9A3A8', top: '#B5493F', legs: '#5A5F6E', shoes: '#3A2F2B', style: 'short', size: .96 }, { skin: '#55301F', hair: '#120D0C', top: '#9AD06B', legs: '#253457', shoes: '#ffffff', style: 'afro', size: .94 }];
export const hero: Look = { skin: '#8A4B32', hair: '#1D1518', top: '#2B3FE0', legs: '#232A45', shoes: '#FF7352', style: 'short', size: 1.02 };
export const friend: Look = { skin: '#B0714B', hair: '#22171A', top: '#FFC65C', legs: '#1F6B66', shoes: '#FFF3E6', style: 'afro', size: .96 };
export const seated = (look: Look, pose: Partial<Pose> = {}, close = false) => { const person = new Person(look, 0, close); person.pose({ time: 1, sit: 1, ...pose }); return person.root; };
