// node tools/pre-skip.mjs [folder] : from every part before the match, straight to the doors; then every part left with Next. With a folder, pictures of the board on the left.
import { open, ok, done } from './show-lib.mjs'; const dir = process.argv[2], g = await open({ stubs: [], w: 1100, h: 760 });
await g.js(`window.run=(s,f)=>{ for(let i=0;i<s*20;i++){ G.step(1/20); if(f?.()) return true; } return false; }; window.press=id=>{ const p=G.show.guide.panel; p.redraw(); G.step(1/20); const r=p.regions.find(x=>x.id===id); r?.fn(); return !!r; }; window.to=(st)=>{ G.match.start({pick:'crewe',seed:12}); run(1.5); let n=0; while(G.show.pre.stage!==st&&n++<14){ if(!press('guide-next')) break; run(2.2); } return G.show.pre.stage; };`);
for (const st of ['arrival', 'train', 'supper', 'trial', 'scores', 'wings', 'interview', 'launch']) {
  const r = await g.js(`const o={at:to('${st}')}; run(1); const P=G.show.pre.at; o.of=P.n+'/'+P.of+' '+Math.round(P.doors)+'s'; return o;`);
  if (dir && /arrival|train|supper|trial|wings/.test(st)) { await g.js(`run(3); G.input.look(.55,-.32); run(.3);`); await g.shot(`${dir}/guide-${st}.jpg`); await g.js('G.input.look(-.55,.32); run(.2)'); }
  const e = await g.js(`const o={}; const t=G.time; press('guide-arena'); run(.2); press('guide-arena'); o.ok=run(12,()=>G.state==='play'&&!G.match.locked&&G.match.clock>=0) || G.state==='play'; run(4); o.t=+(G.time-t).toFixed(1); o.state=G.state; o.pre=G.show.pre.active; o.guide=G.show.guide.panel.mesh.visible; o.scored=G.match.actors.filter(a=>a.score>0).length; o.uniform=G.uniform.which; o.trained=G.build.log.length; o.room=G.show.rooms.room; return o;`);
  ok(r.at === st && e.state === 'play' && !e.pre && !e.guide && e.scored === 24 && e.uniform === 'arena' && e.trained > 0 && !e.room, 'straight to the arena from ' + st, JSON.stringify({ ...r, ...e }));
}
ok(!g.log.length, 'no errors', [...new Set(g.log)].slice(0, 6).join('\n')); await g.close(); done();
