#!/bin/sh
# tools/bodies-hall.sh out.jpg index back : one rival in the practice hall, all systems loaded
cd "$(dirname "$0")/.." && timeout 300 node tools/shot.mjs "seed=3" $1 "
G.match?.start?.({skip:true});for(let i=0;i<60;i++)G.step(1/30);const r=G.rivals.list[$2];const p=r.pos,y=r.yaw||0,D=$3;
G.input.script=()=>{G.camera.position.set(0,0,0);G.rig.updateMatrixWorld(true);const w=new G.THREE.Vector3(p.x-Math.sin(y)*D+.23*D,p.y+1.6,p.z-Math.cos(y)*D);G.camera.position.copy(G.rig.worldToLocal(w));G.camera.lookAt(p.x,p.y+${4:-1.1},p.z)};
for(let i=0;i<8;i++)G.step(1/30);return [r.id,r.body.lod]" 2>&1 | grep -E "calls|rror" | grep -v 404 | cut -c1-200
