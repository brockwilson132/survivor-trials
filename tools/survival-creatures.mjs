// Animal behaviour tests with stand-in people. node tools/survival-creatures.mjs
import { page, report } from './survival-page.mjs';
const r = page('arena=flood&only=creatures', 'shots/survival-pack.jpg', `const C=G.creatures;const P=(x,z)=>new T.Vector3(x,hill(x,z),z);const A=C.standIns;let hits=[];G.events.on('hit',e=>hits.push(e));
const fresh=()=>{C.clear();A.length=0;hits=[];G.water.level=-20;G.weather.dark=0;G.survival=null;};
// population
G.water.level=0;C.reset(5);ok('12 live groups at most',C.count()===12,C.count());const kinds=[...new Set(C.list.map(c=>c.kind))];ok('all species present',kinds.length===6&&C.groups.some(g=>g.kind==='leech'),kinds.join());
ok('land animals start dry',C.list.filter(c=>!c.group).every(c=>hill(c.pos.x,c.pos.z)>-0.05));ok('fish start in water',C.list.filter(c=>c.kind==='fish').every(c=>hill(c.pos.x,c.pos.z)<0));
// wolves hunt a lone person
fresh();A.push(mk('lone',0,0));let W=C.spawn('wolf',P(24,8),4),Pk=C.packs[0],seen={};run(60,()=>{seen[Pk.state]=1;});ok('pack stalks, circles, attacks',seen.stalk&&seen.circle&&seen.attack,Object.keys(seen).join()+' hits '+hits.length);ok('wolves bite, not all at once',hits.length>=3&&hits.length<26,hits.length);ok('bites land on limbs',hits.every(h=>h.kind==='bite'));
const Y=W.every(c=>Math.abs(c.pos.y-hill(c.pos.x,c.pos.z))<.3);ok('wolves stay on the ground',Y);
// three friends together are left alone
fresh();A.push(mk('a',0,0),mk('b',1,0),mk('c',0,1),mk('d',1,1));W=C.spawn('wolf',P(20,5),3);run(45);ok('a group of four is not attacked',hits.length===0,hits.length);
// fire keeps them off
fresh();A.push(mk('camper',0,0));G.survival={flame:(x,z)=>Math.max(0,1-Math.hypot(x-1,z)/7),update(){}};W=C.spawn('wolf',P(20,5),4);let near=99;run(60,()=>{for(const w of W)near=Math.min(near,Math.hypot(w.pos.x,w.pos.z));});ok('fire keeps the pack away',hits.length===0&&near>3,near);
// killing one breaks them
fresh();A.push(mk('fighter',0,0));W=C.spawn('wolf',P(16,5),3);run(18);for(let i=0;i<4&&W[0].alive;i++)W[0].damage({part:'chest',kind:'cut',amount:.5,by:A[0]});ok('a wolf can be killed',!W[0].alive);run(3);ok('losing one makes the pack run',C.packs[0].state==='flee',C.packs[0].state);run(8);ok('and it runs far',W.slice(1).every(w=>Math.hypot(w.pos.x,w.pos.z)>20),Math.min(...W.slice(1).map(w=>Math.hypot(w.pos.x,w.pos.z))));
// boar
fresh();A.push(mk('walker',0,0));let b=C.spawn('boar',P(9,0),1)[0],bs={};b.yaw=Math.PI/2;run(25,()=>{bs[b.state]=1;});ok('boar warns then charges and gores a leg or belly',bs.warn&&bs.charge&&hits.length>0&&hits.length<=4,Object.keys(bs).join()+' '+hits.map(h=>h.part));
fresh();A.push(mk('dodger',0,0));b=C.spawn('boar',P(12,0),1)[0];b.sore=1;b.know=1;b.target=A[0];let dh=0;run(14,(t,dt)=>{const d=Math.hypot(b.pos.x-A[0].pos.x,b.pos.z-A[0].pos.z);if(b.state==='charge'&&d<3.6){const vx=b.vel.x,vz=b.vel.z,l=Math.hypot(vx,vz)||1;A[0].pos.x+=-vz/l*3.4*dt;A[0].pos.z+=vx/l*3.4*dt;}});ok('a sideways dodge beats most charges',hits.length<=1,hits.length);
// boar runs into a tree
fresh();A.push(mk('behindtree',0,0));b=C.spawn('boar',P(14,0),1)[0];b.sore=1;b.know=1;b.target=A[0];const col=G.world.collide;let stun=0;G.world.collide=(p,r)=>{const d=Math.hypot(p.x-3,p.z);if(d<.8+r){p.x=3+(p.x-3)/d*(.8+r);p.z=p.z/d*(.8+r);return true}return false};run(12,()=>{stun=Math.max(stun,b.stun)});G.world.collide=col;ok('a charge into a tree stuns it',stun>.5,stun);
// snake
fresh();A.push(mk('stepper',3,0));let s=C.spawn('snake',P(0,0))[0],hiss=0;run(8,(t,dt)=>{A[0].pos.x=Math.max(.5,3-t*.5);hiss=Math.max(hiss,s.hiss||0);});ok('snake warns, then strikes with venom',hiss>0&&hits.length===1&&A[0].vitals.venom>.3,hits.length+' venom '+A[0].vitals.venom);
fresh();A.push(mk('passer',4,0));s=C.spawn('snake',P(0,0))[0];run(6);ok('keeping back is safe',hits.length===0);
// deer and birds
fresh();A.push(mk('hunter',30,0));let d=C.spawn('deer',P(0,0),2);run(10,(t)=>{A[0].pos.x=30-t*2.4;});ok('deer run from people',d.every(x=>Math.hypot(x.pos.x-A[0].pos.x,x.pos.z)>14),Math.hypot(d[0].pos.x-A[0].pos.x,d[0].pos.z));
fresh();let noise=0;const off=G.events.on('noise',e=>{if(e.kind==='birds')noise++});A.push(mk('stomper',14,0));let g=C.spawn('bird',P(0,0))[0];run(6,t=>{A[0].pos.x=14-t*2.5;});ok('birds flush and give you away',noise===1&&g.state==='fly',g.m[0].pos.y-hill(g.m[0].pos.x,g.m[0].pos.z));run(8);ok('birds land again',g.state==='rest');off();
// leeches
fresh();G.water.level=1;let wx=0,wz=0;for(let i=0;i<4000;i++){const x=(Math.random()-.5)*200,z=(Math.random()-.5)*150,q=1-hill(x,z);if(q>.35&&q<.6){wx=x;wz=z;break}}A.push(mk('wader',wx,wz));C.spawn('leech',P(wx,wz));run(90);ok('leeches attach to waders',C.attached.length>0&&A[0].health.wounds.some(w=>w.kind==='leech'),C.attached.length);const n=C.attached.length;C.pluck(C.attached[0],'pull');ok('a leech can be pulled off',C.attached.length===n-1);
// flood
fresh();b=C.spawn('boar',P(-35,60),2);W=C.spawn('wolf',P(30,58),3);d=C.spawn('deer',P(-20,62),2);const all=[...b,...W,...d];run(70,(t)=>{G.water.level=-4+t*.13;});const up=all.filter(c=>hill(c.pos.x,c.pos.z)>G.water.level-.3).length;ok('animals climb out of a flood',up>=6,up+'/7 at level '+G.water.level.toFixed(1));
// producers
fresh();W=C.spawn('wolf',P(80,60),3);A.push(mk('hider',-40,-20,{crouch:1}));C.drive('wolf',A[0].pos);let md=99;run(60,()=>{for(const w of W)md=Math.min(md,w.pos.distanceTo(A[0].pos))});ok('driven wolves reach the hider',md<9,md);
fresh();A.push(mk('hider',-40,-20));C.drive('boar',A[0].pos);ok('drive brings animals in unseen',C.list.length>0&&C.list.every(c=>c.pos.distanceTo(A[0].pos)>25));C.drive('snake',A[0].pos);
// combat surface and carcass
fresh();b=C.spawn('boar',P(0,0),1)[0];b.yaw=0;const o=new T.Vector3(-3,hill(0,0)+.55,-.2),h=b.hit(o,new T.Vector3(1,0,0),5);ok('ray finds the chest',h&&h.part==='chest'&&h.dist>2.4&&h.dist<3,h&&h.part+' '+h.dist.toFixed(2));ok('ray misses beside it',!b.hit(new T.Vector3(-3,hill(0,0)+.55,3),new T.Vector3(1,0,0),5));b.damage({part:'neck',kind:'pierce',amount:.6});run(200);ok('a deep neck wound tells in the end',!b.alive||b.hp<1.4,b.hp);b.alive&&C.kill(b);const got=[];for(;;){const i=C.harvest(b);if(!i)break;got.push(i)}ok('butchering gives meat then hide',got.join()==='meat,meat,meat,meat,hide',got.join());
// cost with everything on
G.water.level=0;C.reset(5);A.push(mk('p',0,0));const t0=performance.now();run(20);const ms=(performance.now()-t0)/600;ok('update under 1 ms with 12 groups',ms<1,ms);
// picture: a pack round a person
fresh();light();A.push(mk('v',0,0));W=C.spawn('wolf',P(9,4),4);cam(new T.Vector3(0,hill(0,0)+1.65,0),P(6,0).add(new T.Vector3(0,.7,0)));G.scene.fog=new T.Fog('#9aa7a2',12,70);run(12);{const m=new T.Vector3();for(const w of W)m.add(w.pos);m.divideScalar(4);cam(new T.Vector3(0,hill(0,0)+1.65,0),W[0].pos.clone().setY(W[0].pos.y+.5));}G.creatures.rig.render(G.time);G.step=()=>{};ok('draw calls within 10',C.rig.calls()<=10,C.rig.calls());return res;`);
process.exit(report(r) ? 1 : 0);
