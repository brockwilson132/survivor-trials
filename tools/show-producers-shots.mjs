// node tools/show-producers-shots.mjs [names] : pictures of what the Organizers leave in the forest, with every real system. Silent.
import { open } from './show-lib.mjs';
const only = process.argv.slice(2), g = await open({ stubs: [], w: 960, h: 600 });
await g.js(`G.show.voice.say=()=>true; window.speechSynthesis&&(speechSynthesis.speak=()=>{}); const T=G.THREE; const dm=G.combat.damage; G.combat.damage=(a,o)=>a.isPlayer?null:dm(a,o); const kl=G.combat.kill; G.combat.kill=(a,c,b)=>a.isPlayer?null:kl(a,c,b);
  window.run=(s,d=1/20)=>{ for(let t=0;t<s;t+=d) G.step(d); }; window.O=G.show.producers.offers; window.fresh=sd=>{ G.match.start({pick:'quarrington',quick:true,seed:sd,mode:'short'}); for(let i=0;i<900&&G.match.locked;i++) G.step(1/10); O.cool=1e9; run(6); };
  window.stand=(at,d,an=0,up=0)=>{ let best=null; for(let k=0;k<24;k++){ const a=an+k*.2618*(k%2?1:-1), x=at.x+Math.cos(a)*d, z=at.z+Math.sin(a)*d, y=G.world.ground(x,at.y+3,z); if(!Number.isFinite(y)||y<G.water.level+.1||Math.abs(y-at.y)>3+d*.12) continue; const e=new T.Vector3(x,y+1.6,z), q=at.clone(); q.y+=1; if(G.world.sight(e,q)){ best=[x,y,z]; break; } best||=[x,y,z]; } if(!best) best=[at.x+d,at.y,at.z]; const p=new T.Vector3(...best); G.player.place(p,Math.atan2(-(at.x-p.x),-(at.z-p.z))); G.input.look(0,up); G.step(1/60); return +p.distanceTo(at).toFixed(1); };
  window.away=(at,r=9)=>{ for(const x of G.rivals.list) if(x.alive&&x.pos.distanceTo(at)<r) x.pos.x+=40; };`);
const S = async (n, code) => { if (only.length && !only.includes(n)) return; try { const r = await g.js(code + `;G.draw();`); console.log(n, JSON.stringify(await g.shot(`shots/org-${n}.jpg`, false)), JSON.stringify(r) ?? ''); } catch (e) { console.log(n, 'failed', e.message); } };
const table = `fresh(4); const ok=O.offer('table','food'); if(!ok) throw new Error('no table'); const q=O.now.pos;`;
await S('table-far', table + `run(3); window.info=stand(q,55,0,.12); run(.3); await 0; `);
await S('table-near', table + `run(12); stand(q,5.5,1.2,-.08); run(.4)`);
await S('table-open', table + `run(O.now.open+1.5,1/20); away(q,7); const y=O.now.yaw; const p=new G.THREE.Vector3(q.x+Math.sin(y)*1.5+Math.cos(y)*.5,q.y,q.z+Math.cos(y)*1.5-Math.sin(y)*.5); G.player.place(p,y+.2); G.input.look(0,-.62); run(.3)`);
await S('guests', table + `run(O.now.open+22,1/20); stand(q,14,.6,-.02); run(.3)`);
await S('board', `const m=new G.THREE.Mesh(new G.THREE.PlaneGeometry(3.75,2),new G.THREE.MeshBasicMaterial({map:G.show.board,toneMapped:false,depthTest:false})); ${table} run(8); G.show.screen.redraw(); m.renderOrder=99; G.camera.add(m); m.position.z=-1.75; window.bm=m;`);
await S('bait', `window.bm?.removeFromParent(); fresh(6); const h=G.world.HUBS[3]; G.player.place({x:h.x+5,y:G.world.ground(h.x+5,h.y+3,h.z),z:h.z},0); run(1); const ok=O.offer('bait','food'); if(!ok) throw new Error('no bait'); run(1); stand(O.now.pos,3.2,0,-.22); run(.3)`);
await S('sell', `fresh(5); const A=G.player.actor,r=G.rivals.list.find(x=>x.alive); G.rivals.ally(A,r); O.offer('sell','food'); run(1.2)`);
await S('halves', `fresh(5); const A=G.player.actor,r=G.rivals.list.find(x=>x.alive); G.rivals.ally(A,r); const f=new G.THREE.Vector3(-Math.sin(G.rig.rotation.y),0,-Math.cos(G.rig.rotation.y)); r.pos.copy(A.pos).addScaledVector(f,2.6); O.offer('halves','food'); run(.8)`);
await S('wall', `fresh(8); const A=G.player.actor; const c=O.offer('table','food'); const at=O.now?O.now.pos.clone():A.pos.clone(); O.end(); stand(at,20,0); const to=A.pos.clone(); const e=G.show.producers.provoke('wall',at,{toward:to}); run(17); stand(e.pos,12,Math.atan2(e.dz,e.dx),-.03); run(1); `);
console.log([...new Set(g.log)].slice(0, 12).join('\n')); await g.close();
