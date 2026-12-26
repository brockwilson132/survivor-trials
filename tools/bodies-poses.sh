#!/bin/sh
# tools/bodies-poses.sh out.jpg yaw "pose:speed:time ..." : a row of people in the named poses
cd "$(dirname "$0")/.." && tools/bodies-shot.sh $1 "look(0,1.5,-6.4,0,.95,0,46);const L='$3'.split(' ').map(s=>s.split(':'));const B=L.map((l,i)=>mk((i*3+${4:-1})%20,(i-(L.length-1)/2)*7.6/L.length*-1,0,$2));let DUR=1.4;run(DUR,t=>B.forEach((b,i)=>{b.pose(L[i][0]=='X'?'idle':L[i][0],.2,{speed:+(L[i][1]||0)});if(L[i][3]&&t>=DUR-L[i][2]&&!b.zz){b.zz=1;}if(b.zz)b.pose(L[i][3],.1)}));return B.map(b=>b.lod)" $5 | grep -E "error\]|calls|rror" | grep -v 404
