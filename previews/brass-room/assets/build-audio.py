"""Synthesize original arcade cabinet foley (no external samples/music)."""
from pathlib import Path
import array, json, math, random, struct, subprocess, tempfile, wave

OUT=Path(__file__).parent
RATE=48000
rng=random.Random(4109)

def ring(t,f,decay,phase=0):
    return math.sin(2*math.pi*f*t+phase)*math.exp(-decay*t)
def sweep(t,a,b,decay,span):
    return math.sin(2*math.pi*(a*t+(b-a)*t*t/(2*span)))*math.exp(-decay*t)
def kick(t,length,fn,attack=.0006):
    if t<0 or t>=length:return 0.0
    return fn(t)*min(1,t/attack)*min(1,(length-t)/.008)
def noisebank(n):
    rng_state=rng.getstate()
    white=[rng.uniform(-1,1) for _ in range(n)]
    rng.setstate(rng_state)
    last1=last2=last3=0.0
    h=[];m=[];l=[]
    for v in white:
        last1=.66*last1+.34*v
        last2=.92*last2+.08*v
        last3=.986*last3+.014*v
        h.append(v-last1);m.append((last1-last2)*1.5);l.append(last3*3.5)
    return h,m,l

high,mid,low=noisebank(RATE)
def n(a,t): return a[min(len(a)-1,max(0,int(RATE*t)))]
def relay(t):
    def contact(u):
        return .66*ring(u,1510,155)+.37*ring(u,2540,185,.1)+.33*n(high,u)*math.exp(-310*u)
    return .81*kick(t,.06,contact)+.34*kick(t-.019,.055,contact)
def stop(t):
    a=kick(t,.22,lambda u:.68*ring(u,184,44)+.37*ring(u,508,70)+.31*n(mid,u)*math.exp(-90*u))
    b=kick(t-.010,.16,lambda u:.37*ring(u,1120,56)+.19*ring(u,1450,70)+.17*n(high,u)*math.exp(-200*u))
    return a+b
def latch(t):
    a=kick(t,.09,lambda u:.42*ring(u,732,112)+.38*n(high,u)*math.exp(-148*u)+.18*sweep(u,1270,600,75,.045))
    b=kick(t-.022,.12,lambda u:.67*ring(u,394,63)+.29*ring(u,1750,123)+.14*n(mid,u)*math.exp(-113*u))
    c=kick(t-.047,.085,lambda u:.13*ring(u,1150,54)+.12*n(high,u)*math.exp(-103*u))
    return a+b+c
def coin(t):
    def strike(u):
        return .44*ring(u,2530,24)+.34*ring(u,3870,36)+.26*ring(u,1260,28)+.10*ring(u,4970,63)+.18*n(high,u)*math.exp(-165*u)
    return kick(t,.31,strike)+.43*kick(t-.033,.2,strike)+.20*kick(t-.071,.18,strike)
def blast(t):
    a=kick(t,.41,lambda u:.65*sweep(u,103,43,11,.33)+.45*n(low,u)*math.exp(-13*u)+.30*n(mid,u)*math.exp(-17*u),.002)
    b=kick(t-.014,.28,lambda u:.23*n(high,u)*math.exp(-37*u)+.18*ring(u,346,29))
    r=kick(t-.115,.24,lambda u:.18*n(mid,u)*math.exp(-17*u)+.21*ring(u,124,21)+.11*ring(u,477,23),.006)
    return a+b+r

# Starts are aligned to AAC LC frames (1024 samples), followed by guard silence.
cues=[
 ('relay',0,0.086,.31,relay),
 ('reelStop',9216,0.235,.47,stop),
 ('nudgeLatch',24576,0.160,.39,latch),
 ('coinBrass',36864,0.330,.40,coin),
 ('blastBody',57344,0.420,.64,blast),
]
count=81920
pcm=[0]*count
manifest={}
for k,start,length,level,fn in cues:
    size=round(length*RATE)
    x=[fn(i/RATE) for i in range(size)]
    rms=max(abs(v) for v in x)
    for i,v in enumerate(x):pcm[start+i]=max(-32768,min(32767,round(v/rms*level*32767)))
    manifest[k]={'offset':start/RATE,'duration':size/RATE,'sampleOffset':start,'sampleLength':size}
with tempfile.TemporaryDirectory() as tmp:
    src=Path(tmp)/'sprite.wav'
    with wave.open(str(src),'wb') as out:
        out.setparams((1,2,RATE,count,'NONE','not compressed'))
        out.writeframes(struct.pack('<'+'h'*len(pcm),*pcm))
    subprocess.run(['ffmpeg','-y','-v','error','-i',str(src),'-c:a','aac','-b:a','48k','-movflags','+faststart',str(OUT/'mechanical.m4a')],check=True)
    ret=subprocess.run(['ffmpeg','-v','error','-i',str(OUT/'mechanical.m4a'),'-f','s16le','-'],capture_output=True,check=True).stdout
    dec=array.array('h')
    dec.frombytes(ret)
    checks={}
    for k,start,length,level,fn in cues:
        if start+round(length*RATE)>len(dec):raise RuntimeError('Decoded stream shorter than cue')
        offsets=range(-12,13) if start else range(0,13)
        # Envelope/osc phase correlation against the source confirms AAC priming did not shift cues.
        size=min(round(length*RATE),3000)
        delta=max(offsets,key=lambda d:sum(pcm[start+i]*dec[start+i+d] for i in range(size)))
        checks[k]=delta
        if abs(delta)>4:raise RuntimeError(f'Unexpected sample shift: {k}, {delta}')
(OUT/'mechanical.json').write_text(json.dumps({'mime':'audio/mp4','sampleRate':RATE,'cues':manifest},indent=2)+'\n')
print('AAC lengths & priming alignment verified; offsets relative to source:',checks)
