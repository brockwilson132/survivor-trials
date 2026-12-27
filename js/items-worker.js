// Makes the shapes of all loose items beside the game while it starts, each at three distances (items-models.js). If this fails, items.js makes them itself.
import { DEFS } from './items-defs.js';
import { geometry, farGeometry } from './items-models.js';
import './items-props.js';
const out = [], send = []; for (const id in DEFS) { if (DEFS[id].fixed) continue; const L = [geometry(id), ...farGeometry(id)]; out.push([id, L.map((g, i) => { const j = L.indexOf(g); if (j < i) return j; /* the same shape again */ const pack = a => { send.push(a.buffer); return a; }; return { at: Object.entries(g.attributes).map(([k, a]) => [k, pack(a.array), a.itemSize, a.normalized]), ix: g.index && pack(g.index.array) }; })]); }
postMessage(out, [...new Set(send)]);
