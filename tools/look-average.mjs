// node tools/look-average.mjs : writes AVG and SKY_AVG in js/look-land.js, the average color of each landscape picture, shown until the picture has arrived. Run it after tools/look-photo.py or tools/look-sky.py.
// Each picture ends with its smallest size, one ASTC block of 16 bytes, which is that average.
import fs from 'fs'; import path from 'path';
const root = path.join(import.meta.dirname, '..'), read = f => fs.readFileSync(path.join(root, 'art', f)), out = path.join(root, 'js/look-land.js'); let s = fs.readFileSync(out, 'utf8');
const ends = (b, n) => Array.from({ length: n }, (_, k) => { const e = b.length / n * (k + 1); return b.subarray(e - 16, e); }), layers = +s.match(/LAYERS = (\d+)/)[1];
const put = (name, list) => { const now = `const ${name} = '${Buffer.concat(list).toString('base64')}';`; s = s.replace(new RegExp(`const ${name} = '[^']*';`), () => now); };
put('AVG', Array.from({ length: layers }, (_, k) => ends(read(`land/${k}.bin`), 2)).flat()); put('SKY_AVG', ends(read('sky.bin'), 4)); fs.writeFileSync(out, s); console.log('written');
