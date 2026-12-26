#!/bin/sh
# tools/bodies-face.sh out.jpg index "yaws" "<extra js, b is the body>"
cd "$(dirname "$0")/.." && tools/bodies-shot.sh $1 "const FOV=${5:-24},ys=[${3:-0,.7,1.5}];ys.forEach((y,i)=>{const b=G.bodies.create(R[$2]);b.root.position.set((i-1)*.30,1.65-b.S.O[1],0);b.root.rotation.y=y;G.scene.add(b.root);$4});floor.visible=false;look(0,1.60,-1.35,0,1.60,0,FOV)" | grep -E "error\]|calls|Error" | grep -v 404
