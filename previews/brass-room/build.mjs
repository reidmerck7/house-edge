import {readFileSync as read, writeFileSync as write} from 'node:fs';
import {resolve,join} from 'node:path';
const root = resolve(process.argv[2]||'../..');
const plates = resolve(process.argv[3]||'assets');
const tileDir = resolve(process.argv[4]||'assets');
const txt=(...p)=>read(join(...p),'utf8');
const b64=(mime,...p)=>`data:${mime};base64,${read(join(...p)).toString('base64')}`;
const orig=txt(root,'index.html');
function between(a,b){
 const i=orig.indexOf(a),j=orig.indexOf(b,i+1);
 if(i<0||j<i)throw new Error(`Extraction markers missing: ${a} / ${b}`);
 return orig.slice(i,j);
}
const engine=between('/* HOUSE EDGE — game data','/* HOUSE EDGE — canvas renderer:');
const audio=between('/* HOUSE EDGE — audio:','/* HOUSE EDGE — UI:');
const m=JSON.parse(txt(plates,'cabinet.json'));
const [base,practical,accent]=['cabinet-base.webp','cabinet-practicals.webp','cabinet-bounce.webp'].map(f=>b64('image/webp',plates,f));
const raw=JSON.parse(txt(tileDir,'mechanical.json')).cues;
const cueKeys={relay:'relay',reel:'reelStop',latch:'nudgeLatch',coin:'coinBrass',blast:'blastBody'};
const cues=Object.fromEntries(Object.entries(cueKeys).map(([k,v])=>[k,[{start:raw[v].offset,duration:raw[v].duration}]]));
const data={width:m.width,height:m.height,rect:m.opening,marquee:m.title,hasTitle:!!m.hasTitle,
 passes:{base,practical,accent},icons:JSON.parse(txt(tileDir,'icons.json')),audio:{url:b64('audio/mp4',tileDir,'mechanical.m4a'),cues}};
const artScript='globalThis.BrassArt='+JSON.stringify(data).replaceAll('</','<\\/')+';';
const sections={ENGINE:engine,AUDIO:audio,FIXTURES:txt('fixtures.js'),LIGHTING:txt('lighting.js'),ART_DATA:artScript,PLAYER:txt('player.js')};
const doc=txt('template.html').replace(/\/\*__([A-Z_]+)__\*\//g,(_m,k)=>{if(!(k in sections))throw Error('Missing '+k);return sections[k];});
write(process.env.HE_PREVIEW_OUTPUT||'graphics.html',doc);
