"""Render original festival music and foley to local PCM assets."""
import math, random, wave, struct
from pathlib import Path
random.seed(42)
rate=22050
out=Path(__file__).resolve().parents[1]/'public/audio'
out.mkdir(parents=True,exist_ok=True)
def tone(buf,t,d,f,amp=.3,kind='bell',drop=0):
    start=int(t*rate)
    for i in range(min(int(d*rate),len(buf)-start)):
        s=i/rate; u=s/d; ph=2*math.pi*f*(s-drop*s*s/(2*d))
        env=min(1,s/.007)*min(1,(d-s)/.028)*math.exp(-u*(4 if kind!='reed' else 1.8))
        v=math.sin(ph)+.28*math.sin(2*ph)+.12*math.sin(3*ph)
        if kind=='reed':v=.8*math.sin(ph)+.32*math.sin(3*ph)+.1*math.sin(ph*5)
        if kind=='noise':v=random.uniform(-1,1)*(.35+.65*abs(math.sin(ph)))
        buf[start+i]+=amp*env*v
def wav(name,buf):
    with wave.open(str(out/(name+'.wav')),'wb') as w:
        w.setparams((1,2,rate,0,'NONE',''))
        w.writeframes(b''.join(struct.pack('<h',int(28000*max(-1,min(1,x)))) for x in buf))
def hz(note):return 440*2**((note-69)/12)
beat=.415
phrases=[
    [74,78,81,78,76,74,71,None,74,78,83,81,78,None,76,None,73,76,81,85,83,81,78,76,74,None,71,73,74,None,69,None],
    [78,None,76,74,71,74,78,None,79,78,76,74,71,None,67,None,76,None,78,81,85,83,81,76,78,76,74,None,69,None,73,None],
    [74,78,81,86,83,81,78,None,79,None,83,86,88,86,83,None,85,None,81,78,76,81,78,73,74,78,76,None,74,None,69,None],
    [81,None,78,74,76,74,71,None,79,78,76,None,74,None,71,None,73,76,81,None,78,76,73,None,74,69,66,69,74,None,None,None],
]
music=[0.]*int(len(phrases)*32*beat*rate)
for section,mel in enumerate(phrases):
    for i,n in enumerate(mel):
        t=(section*32+i)*beat
        chord=[50,55,57,50][i//8]
        if n:tone(music,t,beat*(1.55 if i%4==0 and mel[(i+1)%32] is None else .88),hz(n),.13,'reed' if section%2==0 else 'bell')
        if section in (1,2) and n and i%2==0:tone(music,t+.012,beat*.68,hz(n-12),.046,'reed')
        if i%4==0:tone(music,t,.55,hz(chord),.21)
        if i%4==2:tone(music,t,.29,hz(chord+7),.12)
        if i%2:
            for m in [0,4,7]:tone(music,t,.2,hz(chord+12+m),.047)
        if section and i%4 in (1,3):tone(music,t,.075,1400,.038,'noise')
wav('village',music)
for name,notes in {'join':[74,78,81],'ready':[81,86],'candy':[88,93,85,90,94,88,96,92],'celebrate':[74,78,81,86,83,86,90],'final':[62,66,69,74,78,81,86,90,93],'metal':[64,79,91]}.items():
    b=[0.]*int(rate*(len(notes)*.095+.55))
    for j,n in enumerate(notes):tone(b,j*.095,.47,hz(n),.31)
    wav(name,b)
for name,f,d in [('weak',180,.17),('impact',118,.29),('power',86,.42),('perfect',76,.55),('board',95,.36),('crack',250,.12),('swing',210,.22),('cheer',410,1.3)]:
    b=[0.]*int(rate*d)
    if name not in ['swing','crack','cheer']:tone(b,0,d,f,.7,'bell',.72)
    tone(b,0,d*(1 if name in ['swing','cheer'] else .5),f,.38,'noise',.5)
    if name=='perfect':tone(b,.06,.36,740,.2)
    if name=='cheer':
        for j in range(22):tone(b,random.uniform(0,.5),random.uniform(.32,.68),random.uniform(330,720),.026,'reed',-.15)
    wav(name,b)
