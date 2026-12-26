#!/bin/sh
# tools/bodies-faces.sh out.jpg first count
cd "$(dirname "$0")/.." && tools/bodies-shot.sh $1 "R.slice($2,$2+$3).forEach((r,i)=>{const b=G.bodies.create(r);b.root.position.set((i-($3-1)/2)*.42,1.65-r.looks.height*.96,0);b.root.rotation.y=${4:-0}+(i%2?.0:.0);G.scene.add(b.root)});floor.visible=false;look(0,1.62,-1.7*$3/3,0,1.6,0,34)" | grep -v agent-proxy | grep -E "error\]|calls|Error" | grep -v 404
