// node tools/rivals-hang.mjs <absolute repo path> <first seed> <last seed> [flood|frost] : whole matches, and everybody who climbs in one place for more than a minute.
const [,,root,a,b,arena='flood']=process.argv; const { boot } = await import(root+'/tools/rivals-stubs.mjs'); const G=await boot({arena}),R=G.rivals;
for(let sd=+a;sd<=+b;sd++){ G.world.makeNow?.(sd,arena); G.match.start({quick:true,seed:sd}); let t=0,lt=-9; const S=new Map(); let shown=0;
 while(t<55*60){ G.step(.1); t=G.time-R.t0; if(!(t>0)){t=0;if(G.time>60)break;continue;}
  if(t-lt>1){ lt=t; for(const r of R.list){ if(!r.alive){S.delete(r);continue;} const m=r.mind; let s=S.get(r); if(!s||Math.hypot(r.pos.x-s.x,r.pos.z-s.z)>2.5||!r.climbing&&!r.swimming&&t-s.c>8){ if(s&&t-s.t>60&&s.log)console.log(`#${sd} ${r.short} END after ${(t-s.t)|0}s`); s={x:r.pos.x,z:r.pos.z,t,c:t,log:0}; S.set(r,s);} if(r.climbing)s.c=t;
   if(t-s.t>45&&r.climbing&&s.log<14&&shown<90){ s.log++;shown++; const q=m.path?.[m.pi]; console.log(`#${sd} t${t|0} ${r.short} ${r.pos.toArray().map(v=>v.toFixed(2))} ->${q?[q.x,q.y,q.z].map(v=>v.toFixed(2))+' '+q.kind+' '+m.pi+'/'+m.path.length:'-'} goal ${m.goal} act ${m.act?.name} st ${r.vitals.stamina.toFixed(2)} sp ${r.fx?.speed?.toFixed(2)} grip ${r.fx?.grip?.left?.toFixed(2)},${r.fx?.grip?.right?.toFixed(2)} jam ${m.jam} q${m.queued?1:0} h${m.held?1:0} arr${m.arrived} dest ${m.hasDest} gait ${m.gait} lvl ${G.water.level.toFixed(1)} snared ${!!r.snared} fight ${m.fight?.phase}`);} } }
  if(R.list.filter(r=>r.alive).length<=1||(!G.match.locked&&G.match.phase==='over'))break; }
 console.log(`#${sd} ${(t/60).toFixed(1)}min stuck ${R.move.stuck}`); }
process.exit(0);
