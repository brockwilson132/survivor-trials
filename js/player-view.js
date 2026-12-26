// What the eyes see on top of the world: comfort narrowing, blood loss, pain, water in the eyes, darkness when leaning into something solid.
// One sphere around the head, drawn last. Hidden completely when there is nothing to show.
import * as THREE from 'three';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export function createView(G, P) {
  const A = P.actor, U = { vig: { value: 0 }, grey: { value: 0 }, dark: { value: 0 }, red: { value: 0 }, water: { value: 0 }, pulse: { value: 0 }, light: { value: .5 }, time: { value: 0 }, side: { value: 0 } };
  const W = { flashR: 0, flashD: 0, side: 0 }; let black = 0, wait = 0, closing = 0; let mesh, beat = 0, narrow = 0;
  W.init = () => {
    mesh = new THREE.Mesh(new THREE.SphereGeometry(1.5, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: U,
      vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 d; uniform float vig, grey, dark, red, water, pulse, light, time, side;
void main(){ vec3 n = normalize(d); float a = acos(clamp(-n.z, -1., 1.)), w = sin(n.x * 9. + n.y * 7. + sin(n.y * 13.) * .8) * .03;
float edge = mix(1.75, .52, vig); float v = smoothstep(edge - .16, edge + .05, a) * step(.01, vig);
float e2 = mix(1.5, .38 - .06 * pulse, grey) + w; float g = smoothstep(e2 - .55, e2 + .25, a);
vec3 c = vec3(.0); float al = v;
float ga = grey * (.42 + .5 * g); vec3 gc = vec3(.34, .35, .36) * light * (1. - g * .9); c = mix(gc, c, al / max(.001, al + ga * (1. - al))); al = al + ga * (1. - al);
float r = red * smoothstep(.25, 1.15, a + w * 2. + n.x * side * .5); c = mix(c, vec3(.28, .012, .008), r * (1. - v)); al = al + r * .85 * (1. - al);
float wa = water * (.10 + .1 * smoothstep(.4, 1.3, a + w)); c = mix(c, vec3(.05, .12, .11), wa * (1. - al)); al = al + wa * (1. - al);
al = al + dark * (1. - al); c *= 1. - dark; gl_FragColor = vec4(c, al); }` }));
    mesh.renderOrder = 9999; mesh.frustumCulled = false; mesh.visible = false; G.camera.add(mesh); W.mesh = mesh; };
  /** red 0..1 is a hit, dark 0..1 a stun; side -1..1 shows where it came from. */
  W.flash = (red = 0, dark = 0, side = 0) => { W.flashR = Math.max(W.flashR, red); W.flashD = Math.max(W.flashD, dark); W.side = side; };
  /** A new place: black at once, then the eyes open. */ W.cut = () => { black = 1; wait = .1; closing = 0; };
  /** The eyes close, ahead of a new place. They open again by themselves if none comes. */ W.close = () => { if (!closing) closing = 1.2; };
  W.reset = () => { W.flashR = W.flashD = narrow = 0; for (const k in U) U[k].value = 0; U.light.value = .5; };
  const lit = () => { if (G.paused && black) U.dark.value = 0; }; // never a black pause menu
  W.update = dt => {
    if (!mesh) return; mesh.onBeforeRender = lit; const M = P.move, h = A.health, f = A.fx; W.flashR *= Math.exp(-dt * 2.2); W.flashD *= Math.exp(-dt * 1.5);
    // narrow only for motion the player's own body did not make
    const fast = Math.max(cl((M.moving - 1.2) / 4), cl(M.turning / 2) * .8) * (P.climbing ? .4 : 1); narrow += ((G.settings.vignette ? fast : 0) - narrow) * Math.min(1, dt * (fast > narrow ? 9 : 4)); U.vig.value = narrow * .72;
    const lost = cl((3.9 - h.blood) / 1.7), vis = f ? cl(1 - f.vision) : 0, air = A.breath < .35 ? (1 - A.breath / .35) * .8 : 0; const grey = cl(Math.max(lost, vis * .9, air, cl((A.shock || 0) - .45) * .8)); U.grey.value += (grey - U.grey.value) * Math.min(1, dt * 1.6);
    const rate = 1.1 + 1.1 * Math.max(lost, air, P.exertion * .6); beat += dt * rate; const b = beat % 1, p = Math.exp(-((b - .1) ** 2) * 260) + .6 * Math.exp(-((b - .32) ** 2) * 260); U.pulse.value = p; if (grey > .25 && b < dt * rate) { G.audio?.play?.('heartbeat', { gain: grey }); G.input.hands.left.pulse(grey * .25, 30); G.input.hands.right.pulse(grey * .25, 30); }
    if (closing > 0) { closing -= dt; black = Math.min(1, black + dt / .3); } else if ((wait -= dt) <= 0) black = Math.max(0, black - dt / .5); const solid = M.inSolid ? cl((M.lean - .3) / .22) : 0; U.dark.value = cl(Math.max(W.flashD, solid, black * black * (3 - 2 * black))); U.red.value = cl(W.flashR + (A.alive ? 0 : .35)); U.side.value = W.side; U.water.value = P.submerged ? 1 : 0; const dk = typeof G.weather?.dark === 'number' ? G.weather.dark : 0; U.light.value = 1 - dk * .8; U.time.value = G.time;
    mesh.visible = U.vig.value > .02 || U.grey.value > .02 || U.dark.value > .01 || U.red.value > .015 || U.water.value > 0; };
  return W;
}
