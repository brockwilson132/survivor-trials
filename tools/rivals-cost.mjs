// node tools/rivals-cost.mjs <absolute repo path> [seconds] : time per step in the opening, by system, and what the slowest steps were doing. No bodies or drawing.
const root=process.argv[2], secs=+(process.argv[3]||60);
const { boot, miniPlayer } = await import(root+'/tools/rivals-stubs.mjs'); const { byId } = await import(root+'/js/rivals-roster.js');
const G=await boot({player:miniPlayer('idle',byId)}),R=G.rivals; let bk={}; for(const k of ['blades','bows'])G.combat[k].update=()=>{}; const kill=G.combat.kill;G.combat.kill=(x,...r)=>x.isPlayer?0:kill(x,...r);
const wrap=(o,k,n)=>{const f=o[k]; if(typeof f!=='function')return console.log('no',n); o[k]=function(...a){const t=performance.now();const r=f.apply(this,a);const e=performance.now()-t;const b=bk[n]||=[0,0];b[0]+=e;b[1]++;return r}};
wrap(R.move,'solve','solve');wrap(R.move,'step','vstep');
for(const k of ['sense','think'])wrap(R.mind,k,k); wrap(R.fight,'step','fstep'); for(const k of ['nav']) wrap(G.world.nav,'path','path'); wrap(G.world,'sight','sight'); wrap(G.world,'ground','ground');wrap(G.world,'ray','ray');
G.world.makeNow(3); G.match.start({quick:true,seed:3}); const all=[], P=G.player.actor; let i=0;
while(G.match.locked && i++<20000) G.step(1/72); const base=JSON.stringify(G.cost);
for(let s=0;s<secs*72;s++){ bk={}; const c0=Object.fromEntries(Object.entries(G.cost).map(([k,v])=>[k,v.sum])); P.health.blood=5;P.health.wounds.length=0;P.mortal=P.down=0; const t=performance.now(); G.step(1/72); const e=performance.now()-t; all.push({t:s/72,e,sys:Object.fromEntries(Object.entries(G.cost).map(([k,v])=>[k,v.sum-(c0[k]||0)])),bk}); }
const q=(L,p)=>L.slice().sort((a,b)=>a-b)[Math.floor(L.length*p)].toFixed(2);
for(const [a,b] of [[0,10],[10,30],[30,secs]]){const L=all.filter(x=>x.t>=a&&x.t<b); console.log(a+'-'+b,'all p50',q(L.map(x=>x.e),.5),'p95',q(L.map(x=>x.e),.95),'p99',q(L.map(x=>x.e),.99)); for(const k in L[0].sys){const l=L.map(x=>x.sys[k]); if(+q(l,.95)>.1)console.log('   ',k,q(l,.5),q(l,.95),q(l,.99));}
 const T=L.slice().sort((x,y)=>y.e-x.e).slice(0,L.length*.07|0), sum={}; for(const x of T)for(const k in x.bk){(sum[k]||=[0,0]);sum[k][0]+=x.bk[k][0]/T.length;sum[k][1]+=x.bk[k][1]/T.length} console.log('    in the slowest:',Object.entries(sum).map(([k,v])=>k+' '+v[0].toFixed(2)+'ms x'+v[1].toFixed(1)).join(', ')); }
process.exit(0);
