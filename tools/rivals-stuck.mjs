// node tools/rivals-stuck.mjs <absolute repo path> <first seed> <last seed> : whole matches, and where people stop getting anywhere.
const root=process.argv[2], a=+process.argv[3], b=+process.argv[4];
const { boot } = await import(root+'/tools/rivals-stubs.mjs'); const G=await boot({}),R=G.rivals;
for(let sd=a;sd<=b;sd++){ const t0=Date.now(); G.world.makeNow?.(sd,'flood'); G.match.start({quick:true,seed:sd}); const H={}; let t=0,n=0,pp=0; const prev=new Map();
 while(t<55*60){ for(const r of R.list) prev.set(r,[r.mind.progT,r.mind.pi]); const s0=R.move.stuck,w0=R.move.warps; G.step(.1); t=G.time-R.t0; if(!(t>0)){t=0;if(G.time>60)break;continue;}
  if(R.move.stuck>s0) for(const r of R.list){ const m=r.mind; if(m.progT===R.now&&prev.get(r)[0]!==R.now&&m.prog===1e9&&(m.jam>0||R.move.warps>w0)){ const q=m.path?.[m.pi]; const k=`${r.short} ${m.goal} at ${r.pos.toArray().map(v=>Math.round(v))} to ${q?[q.x,q.y,q.z].map(v=>+v.toFixed(1)):'-'} ${q?.kind||''} ${r.climbing?'C':''}${r.swimming?'S':''}`; (H[k]||=[0,t]);H[k][0]++; } }
  const al=R.list.filter(r=>r.alive).length; if(al<=1||(!G.match.locked&&G.match.phase==='over'))break; }
 console.log(`#${sd} ${(t/60).toFixed(1)}min stuck ${R.move.stuck} warps ${R.move.warps} paths ${R.move.paths} (${((Date.now()-t0)/1000)|0}s)`); for(const [k,v] of Object.entries(H).sort((x,y)=>y[1][0]-x[1][0]).slice(0,R.move.stuck>50?14:2)) console.log('   ',v[0],(v[1]/60).toFixed(1)+'m',k); }
process.exit(0);
