// node tools/people-film.mjs <out folder> [scene,scene] [seed=21] : short films of people moving in the real game, and a strip of frames of each.
// The camera is put beside somebody and the game is stepped by the clock, so a slow computer still films at the right speed. Needs ffmpeg.
import fs from 'fs'; import path from 'path'; import { spawnSync } from 'child_process'; process.env.CHROME ||= '/opt/pw-browsers/chromium';
const { open } = await import('./show-lib.mjs'), dir = path.resolve(process.argv[2] || 'shots/film'), only = process.argv[3]?.split(',').filter(Boolean), seed = +(process.argv.find(a => a.startsWith('seed='))?.slice(5) || 21); fs.mkdirSync(dir, { recursive: true });
const FPS = 15, W = 640, H = 480;
// stage: which part of the days. at: seconds into it when filming starts. pick: whom to film. cam: metres to the side, up, ahead of them; still: the camera stays where it was put.
export const SCENES = {
  arrival: { stage: 'arrival', at: .1, secs: 7, cam: [2.4, 1.5, 2.0], pick: `L.filter(r=>r.practice.from)[4]` },
  walk: { stage: 'train', at: 3, secs: 5, cam: [2.7, 1.25, .5], pick: `L.filter(r=>r.w.go).sort((a,b)=>b.pos.distanceTo(b.practice.pos)-a.pos.distanceTo(a.practice.pos))[0]` },
  front: { stage: 'train', at: 3, secs: 5, cam: [.4, 1.35, 3], pick: `L.filter(r=>r.w.go).sort((a,b)=>b.pos.distanceTo(b.practice.pos)-a.pos.distanceTo(a.practice.pos))[1]` },
  settle: { stage: 'train', at: 6, secs: 7, cam: [2.2, 1.5, 2.2], still: true, pick: `L.filter(r=>r.w.go).sort((a,b)=>a.pos.distanceTo(a.practice.pos)-b.pos.distanceTo(b.practice.pos))[1]` },
  busy: { stage: 'train', at: 40, secs: 6, eye: [0, 0], pick: `L.sort((a,b)=>a.pos.distanceTo(G.player.actor.pos)-b.pos.distanceTo(G.player.actor.pos))[0]`, cam: [1.5, 1.6, 3.4] },
  blade: { stage: 'train', at: 40, secs: 7, still: true, cam: [1.6, 1.5, 3], pick: `L.filter(r=>r.practice.station==='blade')[0]` },
  bow: { stage: 'train', at: 40, secs: 7, still: true, cam: [1.8, 1.5, 2.4], pick: `L.filter(r=>r.practice.station==='bow')[0]` },
  climb: { stage: 'train', at: 20, secs: 10, still: true, cam: [2.2, 1.9, -3.2], wait: `L.find(r=>G.rivals.drill.up(r))` },
  aid: { stage: 'train', at: 40, secs: 7, still: true, cam: [1.8, 1.4, 1.8], pick: `L.filter(r=>r.practice.station==='aid')[0]` },
  supper: { stage: 'supper', at: .4, secs: 9, still: true, cam: [1.2, 1.35, 2.3], pick: `L.filter(r=>r.practice.from)[0]`, spot: `r.practice.pos` },
  stepin: { stage: 'supper', at: 1, secs: 8, still: true, cam: [2.4, 1.2, .6], pick: `L.filter(r=>r.practice.from)[1]||L[1]`, spot: `r.practice.pos` },
  suppertalk: { stage: 'supper', at: 16, secs: 5, still: true, cam: [.6, 1.3, 1.9], pick: `L[0]` },
  holding: { stage: 'wait', at: 8, secs: 5, still: true, cam: [2.6, 1.5, 2.6], pick: `L.filter(r=>r.seat)[7]` },
  called: { stage: 'wings', at: 13, secs: 6, still: true, cam: [2, 1.4, 1.6], wait: `L.find(r=>r.w?.rose)` },
  door: { stage: 'wait', at: 7, secs: 6, still: true, cam: [.7, 1.6, 4.2], wait: `L.find(r=>r.pos.x>1405.9&&Math.abs(r.yaw-1.57)<.5)` },
  wings: { stage: 'wings', at: 17, secs: 8, still: true, cam: [1.8, 1.6, 2.6], pick: `L.filter(r=>r.w.go||r.w.rose)[0]||L[0]` },
  wingstalk: { stage: 'wings', at: 34, secs: 5, still: true, cam: [1.4, 1.5, 2.2], pick: `L.filter(r=>r.speaking>G.rivals.now||r.poseNow==='talk')[0]||L[3]` },
  match: { stage: 'play', at: 2, secs: 5, cam: [2.8, 1.4, 1.2], pick: `G.rivals.list.filter(r=>r.alive&&Math.hypot(r.vel.x,r.vel.z)>.5)[2]` },
  matchwalk: { stage: 'play', at: 55, secs: 8, cam: [2.8, 1.3, 1.2], pick: `G.rivals.list.filter(r=>r.alive&&Math.hypot(r.vel.x,r.vel.z)>.5&&Math.hypot(r.vel.x,r.vel.z)<2.2)[0]` },
};
const g = await open({ stubs: [], w: W, h: H, query: 'quality=low' });
await g.js(`document.getElementById('intro').hidden=true; G.world.makeNow(${seed}); window.run=(s,h=30)=>{for(let i=0;i<s*h;i++)G.step(1/h)}; window.shut=()=>{for(const o of G.scene.children)if(o.userData?.panel)o.visible=false};
window.go=stage=>{ G.match.start({pick:'crewe',seed:${seed},quick:stage==='play'}); run(.1); if(stage==='play'){let n=0;while(G.match.locked&&n++<800)run(.1);return G.match.phase} let n=0; while(G.show.pre.active&&G.show.pre.stage!==stage&&n++<60){G.match.skip();run(.4)} return G.show.pre.stage; };
const V=G.THREE.Vector3; window.aim=(c,r,still,spot)=>{ const s=window.CAM||={p:new V(),l:new V(),y:0}; const p=spot||r.pos; if(!still||!s.set){ if(!s.set)s.y=r.yaw; else {let d=r.yaw-s.y;d=Math.atan2(Math.sin(d),Math.cos(d));s.y+=d*.06} const y=s.y; s.p.set(p.x+Math.cos(y)*c[0]-Math.sin(y)*c[2],p.y+c[1],p.z-Math.sin(y)*c[0]-Math.cos(y)*c[2]); s.l.set(p.x,p.y+.95,p.z); s.set=1; } else if(!spot){ s.l.x+=(r.pos.x-s.l.x)*.15; s.l.z+=(r.pos.z-s.l.z)*.15; } };
const cam=new G.THREE.PerspectiveCamera(50,${W}/${H},.05,400); { const u=G.bodies.update; G.bodies.update=function(dt){ const k=G.camera; if(window.CAM?.set){cam.updateMatrixWorld(true);G.camera=cam;} try{u.call(this,dt)}finally{G.camera=k} }; } /* people near the filming camera get their full shape */ window.snap=()=>{ G.settings.body=false; G.rig.visible=false;  const s=window.CAM; cam.position.copy(s.p); cam.lookAt(s.l); cam.updateMatrixWorld(true); const old=G.camera; G.renderer.render(G.scene,cam); const o=G.canvas.toDataURL('image/jpeg',.88); G.rig.visible=true; return o; }; window.cam=cam;`);
for (const [name, S] of Object.entries(SCENES)) { if (only && !only.includes(name)) continue; const t0 = Date.now();
  const info = await g.js(`window.CAM=null; const got=go('${S.stage}'); for(let k=0;k<60&&(G.bodies.pending||0);k++)await new Promise(r=>setTimeout(r,200)); run(${S.at}); let L=G.rivals.list.filter(r=>r.practice&&!r.hidden&&r.w), r; ${S.wait ? `for(let k=0;k<400&&!((L=G.rivals.list.filter(r=>r.practice&&!r.hidden&&r.w)),r=${S.wait});k++)run(.1);` : `r=${S.pick};`} window.R1=r; if(!r) return {got,none:1}; window.spot=${S.spot || 'null'}; aim(${JSON.stringify(S.cam)},r,${!!S.still},spot); cam.position.copy(CAM.p); cam.lookAt(CAM.l); return {got,who:r.short,pose:r.poseNow};`);
  if (info.none) { console.log(name, 'nobody to film', JSON.stringify(info)); continue; } const tmp = path.join('/tmp', 'film-' + name); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true }); const n = Math.round(S.secs * FPS); await g.js(`for(let k=0;k<30;k++){G.step(.0001);await new Promise(r=>setTimeout(r,50));}`); // their shapes arrive
  for (let i = 0; i < n; i++) { const o = await g.js(`run(1/${FPS},${FPS * 4}); aim(${JSON.stringify(S.cam)},R1,${!!S.still},spot); shut(); return {img:snap(),p:R1.poseNow,v:+Math.hypot(R1.vel.x,R1.vel.z).toFixed(2)};`); fs.writeFileSync(path.join(tmp, String(i).padStart(4, '0') + '.jpg'), Buffer.from(o.img.split(',')[1], 'base64')); (info.log ||= []).push(o.p + o.v); }
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', FPS, '-i', path.join(tmp, '%04d.jpg'), '-c:v', 'libx264', '-crf', '23', '-pix_fmt', 'yuv420p', path.join(dir, name + '.mp4')]); const every = Math.max(1, Math.floor(n / 15)); spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', FPS, '-i', path.join(tmp, '%04d.jpg'), '-vf', `select=not(mod(n\\,${every})),scale=384:-1,tile=5x3`, '-frames:v', '1', '-q:v', '4', path.join(dir, name + '.jpg')]);
  console.log(name, info.got, info.who, [...new Set(info.log)].slice(0, 12).join(' '), ((Date.now() - t0) / 1000).toFixed(0) + ' s'); }
if (g.log.length) console.log([...new Set(g.log)].slice(0, 5).join('\n')); await g.close();
