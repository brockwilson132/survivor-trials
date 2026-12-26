#!/bin/sh
# tools/bodies-heads.sh out.jpg lod yaw first : ten heads in two rows
cd "$(dirname "$0")/.." && tools/bodies-shot.sh $1 "for(let k=0;k<10;k++){const b=mk($4+k,((k%5)-2)*-.36,0,$3+(k%2?.0:.0));b.want=()=>$2;b.near=0;b.setLod($2);b.root.position.y=(k<5?1.86:1.45)-b.S.O[1];b.root.position.z=k<5?.35:0;}floor.visible=false;look(0,1.65,-1.75,0,1.63,0,32);run(.3)" | grep -E "error\]|calls|rror" | grep -v 404
