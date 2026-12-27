// Grows the next forest off the main thread.
import { makeMap, buffers } from './world-make.js'; import { detail } from './detail.js';
onmessage = e => { const { seed, arena } = e.data; detail(e.data.detail); try { const map = makeMap(seed, { arena }); postMessage({ seed, map }, buffers(map)); } catch (err) { postMessage({ seed, error: err.stack || String(err) }); } };
