// node tools/pre-time.mjs [skip] : how long each part of the days before the match takes for somebody who answers after a few seconds and never rushes; with skip, how fast the parts can be left.
import { open, done } from './show-lib.mjs'; const g = await open({ stubs: [], w: 640, h: 400 }), skip = process.argv.includes('skip');
const r = await g.js(`const S=G.show, T=S.talk, L=[]; G.events.on('pre',e=>L.push([e.stage,G.time])); G.match.start({pick:'crewe',seed:12}); let wait=0, asked=0, n=0; const t0=G.time;
  while((S.pre.active||G.state!=='play')&&n++<20*60*40){ G.step(1/20); if(n%200===0) await new Promise(r=>setTimeout(r,0)); const st=S.pre.stage; if(${skip}){ if(n%40===0&&S.pre.active) S.pre.skip(); continue; }
    if(T.on){ wait+=1/20; if(wait>7){ wait=0; asked++; if(T.state==='idle'||T.data) T.card?.(0); G.step(1/20); T.next?.(); } } else wait=0;
    if(st==='trial'&&S.trial.time>75) S.trial.leave('walk'); if(st==='launch'&&S.pre.left<18){ const p=G.player.pos; } }
  L.push(['doors',G.time]); return {rows:L.slice(0,-1).map((x,i)=>[x[0],Math.round(L[i+1][1]-x[1])]), total:Math.round(G.time-t0), asked};`);
for (const [k, s] of r.rows) console.log(k.padEnd(10), s + ' s'); console.log('minutes', (r.total / 60).toFixed(1), 'questions', r.asked, [...new Set(g.log)].slice(0, 5).join('\n')); await g.close(); done();
