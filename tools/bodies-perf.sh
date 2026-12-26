#!/bin/sh
# Cost of 19 people, and whether resets leak.
cd "$(dirname "$0")/.." && tools/bodies-shot.sh $1 "
const t00=performance.now();const B=R.slice(0,19).map((r,i)=>{const a=i*2.4,d=i<6?2+i*.4:6+i*2.6;const b=mk(i,Math.sin(a)*d*.5,-1+d,0);b.v=d;return b});run(.1);look(0,1.6,-3,0,1.2,3,75);const build=performance.now()-t00;
const go=()=>{for(let k=0;k<300;k++){B.forEach((b,i)=>{b.root.position.z+=(i%2?.02:-.02)*(k%200<100?1:-1);b.pose(['walk','run','idle','guard','crouch'][i%5]);b.aimAt(G.camera.position)});G.step(1/72)}};go();const t0=performance.now();for(let k=0;k<300;k++){B.forEach((b,i)=>{b.root.position.z+=(i%2?.02:-.02)*(k%200<100?1:-1);b.pose(['walk','run','idle','guard','crouch'][i%5])});G.bodies.update(1/72)}const alive=(performance.now()-t0)/300;
G.draw();const I=G.renderer.info,calls=I.render.calls,tris=I.render.triangles,lods=B.map(b=>b.lod).join('');
B.slice(0,8).forEach(b=>b.ragdoll(new T.Vector3(1,1,1)));const t1=performance.now();for(let k=0;k<60;k++)G.bodies.update(1/72);const rag=(performance.now()-t1)/60;
const snap=()=>({geo:I.memory.geometries,tex:I.memory.textures,prog:I.programs.length,kids:G.scene.children.length,live:G.bodies.list.size,items:G.items.all.size,batch:G.items.batch.instanceCount});
const round=()=>{B.length=0;R.slice(0,19).forEach((r,i)=>{const b=G.bodies.create(r);if(!b.root.parent)G.scene.add(b.root);b.wound('chest','cut',.7);const s=G.items.spawn('sword',new T.Vector3());b.attach(s);s.holder=b;if(i%3==0)b.ragdoll();B.push(b)});for(let i=0;i<150;i++)G.items.spawn(Object.keys(G.items.defs)[i%60],new T.Vector3(i*.1,1,2));G.fx.blood(new T.Vector3(0,1,0),new T.Vector3(1,0,0),1);const f=G.fx.fire(new T.Vector3(1,0,0),.6);run(.4);G.draw();G.reset(5);G.step(1/72);G.draw();return snap()};
const s=[round(),round(),round(),round(),round()];return {build,alive,rag,calls,tris,lods,first:s[0],second:s[1],last:s[4],reused:B.length}" | grep -E "calls|rror" | grep -v 404
