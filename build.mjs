// Assembles index.html from src/. The engine segment must stay byte-identical to 0.4.2.
import fs from 'node:fs'; import crypto from 'node:crypto';
const r = f => fs.readFileSync(new URL('./src/'+f, import.meta.url), 'utf8');
const order = ['shell-head.html','engine.js','render.js','audio.js','ui.js','meta.js','versus.js','inspector.js','readout.js','shell-tail.html'];
const out = order.map(r).join('\n');
fs.writeFileSync(new URL('./index.html', import.meta.url), out);
const h = crypto.createHash('sha256').update(r('engine.js')).digest('hex');
console.log('built index.html', Math.round(out.length/1024)+' KB', 'engine sha256', h.slice(0,16));
