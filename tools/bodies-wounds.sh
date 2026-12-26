#!/bin/sh
cd "$(dirname "$0")/.." && tools/bodies-shot.sh $1 "const A=mk(1,.55,0,.2),B=mk(12,-.15,0,-.1),C=mk(6,-.8,0,-.3);const S=(b,p,k,s,x,y,z,d)=>{const v=b.root.localToWorld(new T.Vector3(x,y,z));return b.wound(p,k,s,v,new T.Vector3(...d))};
run(.5,()=>{A.pose('idle');B.pose('idle');C.pose('idle')});S(A,'chest','cut',.8,-.05,1.35,-.2,[1,-.6,0]);S(A,'head','cut',.5,.03,1.70,-.12,[1,.4,0]);S(A,'legR','pierce',.8,.12,.75,-.12,[0,0,1]);S(A,'armL','cut',.7,-.28,1.2,-.1,[0,-.3,1]);
S(B,'belly','pierce',.9,.03,1.05,-.2,[0,0,1]);S(B,'head','blunt',.8,-.05,1.55,-.1,[0,0,1]);S(B,'legL','bite',.8,-.1,.7,-.1,[1,0,0]);C.wound('chest','burn',.8);C.wound('neck','cut',.6);C.wound('legR','cut',.7);C.wounds.forEach((w,i)=>i==2&&C.treat(w));const h=A.hit(new T.Vector3(.55,1.2,-3),new T.Vector3(0,0,1),10);
run(14,()=>{A.pose('idle');B.pose('idle');C.pose('idle')});${3:-};look(${2:--.1,1.35,-2.3,-.1,1.05,0,46});G.step(1/30);return h&&[h.part,h.dist,h.point]" | grep -v 404 | grep -E "calls|rror"
