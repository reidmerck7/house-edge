"""Original vector drawings for the House Edge cabinet icon preview."""
from pathlib import Path
import json, math

OUT=Path(__file__).parent
BASE={
 'gold':('#fff1a3','#f3b948','#8a4629'), 'red':('#ff777a','#e62758','#72143c'),
 'yellow':('#fff07b','#edb72b','#996208'), 'citrus':('#fff6a4','#ffde49','#ac7320'),
 'green':('#adff9d','#43c174','#17614e'), 'blue':('#d4f9ff','#83c8ec','#3c5189'),
 'teal':('#a9fff5','#38c5b6','#236477'), 'berry':('#ffadcb','#ed4d89','#7b2058'),
 'violet':('#f2ceff','#a962f1','#54247c'), 'wine':('#8d80ba','#493969','#211534'),
 'bronze':('#ffd496','#a76838','#523025'),
}
EDGE={'gold':'#ffe7a6','red':'#ff929f','yellow':'#fff690','citrus':'#fff7a6',
      'green':'#a2efd1','blue':'#cef1ff','teal':'#a1f2ed','berry':'#ffb8d7',
      'violet':'#e9b7ff','wine':'#b29bda','bronze':'#e9bc82'}
def defs(keys):
    nodes=[]
    for k in keys:
        top, mid, bot=BASE[k]
        nodes.append(f'<linearGradient id="{k}" x1="0%" y1="0%" x2="78%" y2="100%"><stop stop-color="{top}"/><stop offset=".53" stop-color="{mid}"/><stop offset=".55" stop-color="{mid}"/><stop offset="1" stop-color="{bot}"/></linearGradient>')
    return '<defs>'+''.join(nodes)+'</defs>'
def draw(d, fill='none', edge='#c9955d', width=1.4, **kw):
    fill=('url(#'+fill+')') if fill in BASE else fill
    extra=' '.join(f'{k.replace("_","-")}="{v}"' for k,v in kw.items())
    return f'<path d="{d}" fill="{fill}" stroke="{edge}" stroke-width="{width}" {extra}/>'
def enamel(d,fill):
    return draw(d,'#080813','#0b0815',3.4,transform='translate(1.15 2.5)')+draw(d,fill,'#100919',3.8)+draw(d,fill,EDGE.get(fill,'#f0c78a'),1.65)
def line(d,col='#fff2bf',w=1.8,o=.72):
    return draw(d,'none',col,w,opacity=o)
def dot(x,y,r,c,stroke='none',w=1):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}" stroke="{stroke}" stroke-width="{w}"/>'
def wrap(keys,markup):
    return '<svg xmlns="http://www.w3.org/2000/svg" width="288" height="288" viewBox="0 0 96 96" stroke-linecap="round" stroke-linejoin="round">'+defs(keys)+markup+'</svg>'
def petal(pts):
    return 'M'+' '.join(f'{x:.2f},{y:.2f}' for x,y in pts)+'Z'
def polar(n,r,inner=None,off=-math.pi/2):
    return [(48+((inner if i%2 else r) if inner else r)*math.cos(off+2*math.pi*i/n),
             48+((inner if i%2 else r) if inner else r)*math.sin(off+2*math.pi*i/n))
            for i in range(n)]
gems={}

# Coin: a reeded lower wall, Art Deco H monogram, radial rim and diamond stamps.
circ='M48 12a33 33 0 1 0 0 66a33 33 0 1 0 0-66Z'
tails='M15 44v8a33 33 0 0 0 66 0v-8'
reeds=''.join(line(f'M{x} {y}l1 5','#542c24',1.25,.7) for x,y in [(19,54),(23,61),(30,67),(38,71),(47,73),(56,72),(64,68),(71,63),(76,57)])
gems['coin']=wrap(['gold','bronze'],
 enamel(tails,'bronze')+reeds+enamel(circ,'gold')+
 draw('M48 19a26 26 0 1 0 0 52a26 26 0 1 0 0-52Z','bronze','#f6d69c',1.5)+
 draw('M48 22a23 23 0 1 0 0 46a23 23 0 1 0 0-46Z','gold','#925329',1)+
 draw('M36 33h7v9h10v-9h7v24h-7V47H43v10h-7Z','#693424','#ffebad',1.2)+
 draw('M48 26l2 2-2 2-2-2Z M48 61l2 2-2 2-2-2Z M29 45l2-2 2 2-2 2Z M63 45l2-2 2 2-2 2Z','#fff1b6','none')+
 line('M21 39a29 29 0 0 1 28-22',w=2.65))

# Cherry: the paired fruit hosts a diagonal stem and a small scalloped leaf.
left='M19 43q9-8 21-2 12 5 10 18-3 18-18 20Q13 77 12 61q-1-11 7-18Z'
right='M57 47q13-9 23 2 9 9 3 24-5 12-18 11-15-2-18-16-3-13 10-21Z'
gems['cherry']=wrap(['green','red','berry'],
 draw('M31 49c9-7 7-21 20-35M66 53Q60 33 51 14','none','#231521',5)+
 draw('M31 49c9-7 7-21 20-35M66 53Q60 33 51 14','none','#d6be82',2.5)+
 enamel('M49 20c5-9 16-13 30-8-5 11-16 17-30 8Z','green')+
 line('M51 21c9 0 14-3 21-7','#dcf4a6',1.5,.63)+
 enamel(left,'red')+enamel(right,'berry')+line('M16 61c0-6 3-12 11-14m25 17c0-7 4-11 10-13')+
 line('M22 45q9-5 17 1m21 1q8-4 15 1','#ffd39d',1.2,.8)+
 line('M35 74c5-2 8-7 9-11m27 17c4-2 7-5 9-10','#cf638d',1.2,.6))

# Lemon: vivid whole fruit plus explicitly segmented citrus wedge.
gems['lemon']=wrap(['green','yellow','citrus'],
 enamel('M47 27c2-12 15-15 25-12-5 10-15 14-25 12Z','green')+
 line('M49 27l18-10','#d7eeb1',1.6,.7)+
 enamel('M19 56c1-20 22-32 39-28 6 1 10 5 12 9l6 3-2 8c1 11-9 24-18 29-12 7-25 5-32-1-3-2-10-2-10-7 1-7 4-7 5-13Z','yellow')+
 line('M22 55c5-14 19-22 31-22',w=2)+
 enamel('M38 64 83 40c9 17 1 35-12 42-12 6-26-1-33-18Z','citrus')+
 line('M42 63c9 14 21 17 31 12 11-7 13-20 7-31','#fff7d6',2.6,.9)+
 line('M42 64l40-21 M59 55l5 23 M60 54l17 14 M64 52l19 6','#fff7d6',1.4,.92)+
 ''.join(dot(x,y,.75,'#ffe393') for x,y in [(26,55),(29,50),(33,46),(25,62),(31,58),(37,49)]))

# Strawberry: spear-shaped red enamel, pale inset seeds, angular green crown.
gems['strawberry']=wrap(['red','green'],
 enamel('M18 38q5-13 18-13 8 0 13 4 18-11 27 2 11 15-9 40-12 14-19 18-7-2-20-17Q12 52 18 38Z','red')+
 enamel('M49 33c-8-2-19-10-22-16 7-2 14 2 19 5l1-13 6 1 1 12c6-5 13-7 21-5-4 7-11 12-18 15l4 10-11-7-9 9 2-12-15 3 10-8Z','green')+
 line('M49 32l2-13m0 14 17-11m-28 6-9-7','#e7eeb2',1.3,.65)+
 line('M23 44c-2 11 4 24 13 32','#ffd3a7',1.7,.63)+
 ''.join(f'<ellipse cx="{x}" cy="{y}" rx="1.8" ry="3.1" transform="rotate({a} {x} {y})" fill="#ffdb90" stroke="#7e2546" stroke-width=".8"/>' for x,y,a in [(29,48,-28),(41,47,-14),(53,47,7),(67,46,27),(36,58,-21),(49,58,2),(61,58,24),(42,70,-9),(53,70,14),(48,79,3)]))

# Star: a five-point seal with alternating reflective facets.
star=polar(10,38,17)
gems['star']=wrap(['gold','bronze'],
 enamel(petal(star),'gold')+
 ''.join(draw(petal([star[i],star[(i+1)%10],(48,48)]),'#fff3b5' if i%2==0 else '#805020','none',0,opacity=.36 if i%2==0 else .26) for i in range(10))+
 line('M48 13v34L15 37m34 11 21 29m-21-29 33-12m-34 12-21 30','#fff4be',1.65,.87)+
 draw('M48 37l4 8 8 3-8 4-4 8-4-8-8-4 8-3Z','#fff3bf','#b27e42',1)+
 ''.join(draw(f'M{x} {y-4}l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z','#fff1ba','none',0) for x,y in [(19,24),(77,66),(17,68),(77,21)]))

# Moon: crescent of cool enamel set in a champagne-wire frame.
moon='M60 13c-20 5-30 24-21 43 7 17 27 23 43 15C73 88 48 92 29 80c-22-13-25-43-10-59 10-11 26-15 41-8Z'
gems['moon']=wrap(['blue','teal'],
 enamel(moon,'blue')+
 draw('M60 13c-20 5-30 24-21 43 7 17 27 23 43 15-13 9-34 8-46-5C21 48 31 22 60 13Z','teal','#b7ffff',1)+
 line('M48 16C28 17 17 32 17 50c0 11 4 18 11 24','#e2f7e9',2,.86)+
 ''.join(dot(x,y,r,'#5e73a0','#adcadd',.9) for x,y,r in [(25,44,3.6),(32,65,4.5),(19,54,1.8),(46,80,2.5)])+
 draw('M70 27l2.5 7 7.5 2.5-7.5 2.5-2.5 7-2.5-7-7.5-2.5 7.5-2.5Z','#ffe4a1','#b47742',1.2)+
 draw('M82 49l1.2 3.8 3.8 1.2-3.8 1.2L82 59l-1.2-3.8L77 54l3.8-1.2Z','#fbdf9c','none'))

# Bomb: spherical plum casing, brass cap, and ember red-orange.
gems['bomb']=wrap(['wine','bronze','gold'],
 draw('M65 31q0-14 8-17c6-2 9 4 7 8','none','#24141c',5)+
 line('M65 31q0-14 8-17c6-2 9 4 7 8','#dea776',2.5,1)+
 draw('M85 25l1 4 5 1-5 2-1 4-2-4-4-2 4-1Z','#ffd58a','#ac4b3c',1.3)+
 enamel('M54 27l13-5 6 11-13 7Z','bronze')+
 enamel('M45 30c17 0 29 11 31 27 3 19-12 31-30 31S12 76 12 59c0-17 15-29 33-29Z','wine')+
 line('M21 59c1-11 11-21 24-22','#ebbbeb',3,.85)+
 line('M31 81c12 5 27 3 36-9','#be80a1',1.4,.65)+
 draw('M46 46l10 12-10 13-10-13Z','bronze','#ffdb9f',1.15)+
 draw('M46 51l-4 9h5l-2 6 7-10h-5Z','#fff0bb','none')+
 line('M84 22l4-4m1 10 4-1','#fff1a0',1.2,.92))

# Dynamite: three diagonal red sticks with brass belt and bent fuse.
gems['dynamite']=wrap(['red','berry','bronze','gold'],
 line('M67 22q1-9 9-11t9 6','#582d38',5,1)+line('M67 22q1-9 9-11t9 6','#e7bd86',2.4,1)+
 draw('M87 18l2 4 4 2-4 1-2 5-2-5-5-1 5-2Z','#ffe1a6','#c45c43',1.2)+
 enamel('M58 21q7-3 15 4l9 11q2 3-1 7L40 79q-6 5-14-1L13 66q-4-5 1-10Z','berry')+
 enamel('M53 24q4-4 10 0l5 6q4 4 0 8L27 73q-5 4-10 0l-5-5q-4-4 0-8Z','red')+
 enamel('M67 33q5-4 9 0l6 6q4 5-1 9L42 84q-6 4-10 0l-6-6q-3-4 1-8Z','red')+
 line('M17 60l37-33m-22 43 38-35','#ffbdaa',1.5,.8)+
 enamel('M35 39l25 26-13 12-25-26Z','bronze')+
 line('M30 48l19 20m-14-25 19 20','#ffe0a8',1.25,.78)+
 draw('M42 53l4-4 6 6-4 4Z','gold','#ffe4ab',1))

# Gear: hard tooth silhouette, industrial jade and a proper open spindle.
teeth=[]
for i in range(8):
    mid=-math.pi/2+i*math.pi/4
    for da, r in [(-.393,28),(-.26,28),(-.205,37),(.205,37),(.26,28),(.393,28)]:
        teeth.append((48+r*math.cos(mid+da),48+r*math.sin(mid+da)))
hole='M48 38a10 10 0 1 0 0 20a10 10 0 1 0 0-20Z'
outline=petal(teeth)+hole
gems['gear']=wrap(['teal','bronze'],
 draw(outline,'teal','#20131e',3.6,fill_rule='evenodd')+
 draw(outline,'teal','#a1f2ed',1.65,fill_rule='evenodd')+
 draw('M48 27a21 21 0 1 0 0 42a21 21 0 1 0 0-42Z '+hole,'teal','#b9eee6',1.5,fill_rule='evenodd')+
 line('M27 47a21 21 0 0 1 20-20 M37 49a11 11 0 0 1 10-11','#ddfff8',1.6,.92)+
 ''.join(dot(x,y,1.7,'#e7cf9e','#6c594c',.7) for x,y in polar(6,16)))

# Wrench: broad cold blue jaws, chamfered handle, brass shoulder.
wrench='M77 12c-10-3-21 1-26 11-3 7-2 14 1 19L20 72q-8 8 0 15 6 4 12-1l33-33q15 5 25-8c3-5 4-10 3-16L80 40l-9-2-5-9Z'
hole2='M25 76a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7Z'
gems['wrench']=wrap(['blue','bronze','teal'],
 f'<g transform="translate(1 0) scale(.93 .99)">'+
 draw(wrench+hole2,'blue','#261727',4,fill_rule='evenodd')+
 draw(wrench+hole2,'blue','#d5f6ff',1.65,fill_rule='evenodd')+
 line('M54 38c-2-10 5-20 14-22m-44 57 35-34','#e5f9f3',2.1,.87)+
 enamel('M45 54l10 8-20 20-10-8Z','teal')+
 draw('M51 47l4-4 11 9-5 5Z','bronze','#ffe2a7',1)+
 line('M44 60 30 74m7-1 10-10','#c0eee7',1.4,.75)+'</g>')

# Geode: rounded rocky frame, open violet facets, small high-contrast spark.
geode='M49 13 68 20 80 37 84 57 71 78 49 87 28 81 14 64 12 46 25 26Z'
gems['geode']=wrap(['wine','violet','bronze'],
 enamel(geode,'wine')+
 enamel('M49 21 66 28 75 42 77 57 66 71 50 78 33 74 21 60 21 48 33 32Z','bronze')+
 draw('M48 25l15 9 9 11 2 11-10 12-14 7-15-4-9-12V49l10-13Z','wine','#f3cb98',1.25)+
 draw('M33 67 34 45 41 36 48 44 48 70Z','violet','#f2c5fa',1.2)+
 draw('M43 71 46 38 55 27 62 37 59 68 52 75Z','violet','#f2d1f6',1.3)+
 draw('M57 69 59 48 66 40 71 52 67 64Z','violet','#f2c5fa',1.2)+
 line('M52 71l4-32-1-10m-15 38 4-19-3-11m22 28 5-13','#fff3ed',1.45,.82)+
 line('M28 35l15-13m20 56 12-12','#ffdcac',1.3,.86)+
 draw('M73 20l1 4 5 2-5 1-1 4-1-4-5-1 5-2Z','#ffe9b1','none'))

# Piggy: a savings bank, soft rose enamel, slot and coin separate silhouettes.
body='M24 34q12-11 33-7l6 2 8-9 4 13q7 4 8 13l7 1v15l-10 3-8 11-1 8H60l-3-7-15 1-3 7H28l-1-10q-15-6-15-20 0-13 12-21Z'
gems['piggy']=wrap(['berry','red','gold'],
 draw('M17 53c-8 8-15-1-9-6 3-3 8 2 3 4','none','#25131e',5)+
 line('M17 53c-8 8-15-1-9-6 3-3 8 2 3 4','#e49f9b',2.3,1)+
 enamel(body,'berry')+
 enamel('M79 48l11-1v15l-11 3q-7-1-7-8 0-6 7-9Z','red')+
 line('M21 50c3-12 17-18 30-17','#ffe0d2',2,.85)+
 line('M63 31l6-6 3 10','#ffb9b7',1.5,.8)+
 dot(70,45,2.5,'#3e1732','#ffe5a8',.9)+dot(81,54,1.2,'#7c3859')+dot(85,54,1.2,'#7c3859')+
 line('M37 30q8-3 16-1','#311320',2.5,1)+
 enamel('M45 10a8 8 0 1 0 0 16a8 8 0 1 0 0-16Z','gold')+
 line('M45 14v8m-2-7h4m-4 6h4','#8c4d22',1.4,.94)+
 line('M37 72q12 4 22 0','#eb8a9d',1.5,.7))

(OUT/'icons-night.json').write_text(json.dumps(gems,ensure_ascii=False,separators=(',',':'))+'\n')

