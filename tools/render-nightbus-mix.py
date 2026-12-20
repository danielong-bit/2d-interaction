"""Render from nine uncut local dialogue files named for the timeline + meow.ogg.
python tools/render-nightbus-mix.py takes output.mp3 --embed --stems export
Requires FFmpeg, SciPy, NumPy. All buses share one sample grid. No TTS calls.
"""
from argparse import ArgumentParser
from pathlib import Path
import base64
import json
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt

ROOT = Path(__file__).resolve().parents[1]
GAME = ROOT / 'public' / 'ghost-bridge'
SR = 24000
rng = np.random.default_rng(61219)

parser = ArgumentParser()
parser.add_argument('--stems',type=Path)
parser.add_argument('takes', type=Path)
parser.add_argument('mp3', type=Path)
parser.add_argument('--embed', action='store_true')
args = parser.parse_args()
timeline = (GAME/'nightbus-timeline.js').read_text()
shots = json.loads(timeline.split('LingfoNightBusCut = ',1)[1].split(';',1)[0])
promo = json.loads(timeline.split('LingfoNightBusPromo = ',1)[1].strip().rstrip(';'))
starts = {}
duration = 0
for shot in shots:
    starts[shot['id']] = duration
    duration += shot['seconds']
N = round(duration*SR)
scene_t = np.arange(N)/SR
score = np.zeros((N,2), np.float32)
fx = np.zeros_like(score)
lin = np.zeros_like(score)
aunt = np.zeros_like(score)
phone = np.zeros_like(score)
duck = np.ones(N, np.float32)
phone_dialogue = np.ones(N, np.float32)

def time(n):
    return np.arange(round(n*SR))/SR

def smooth(x):
    return np.clip(x,0,1)**2 * (3 - 2*np.clip(x,0,1))

def room(t, lo, hi):
    return smooth((scene_t-t)/lo)*smooth((hi-scene_t)/lo)

def decode(path, filt='anull'):
    samples=subprocess.check_output(['ffmpeg','-nostdin','-v','error','-i',str(path),'-af',filt,'-ar',str(SR),'-ac','1','-f','f32le','-'])
    return np.frombuffer(samples,dtype='<f4')

def band(x,cut,kind='bandpass'):
    return sosfilt(butter(3,cut,fs=SR,btype=kind,output='sos'),x)

def norm(x, amplitude):
    return x * (amplitude/max(.0001,np.max(np.abs(x))))

def put(track, when, samples, pan=0):
    i=round(when*SR)
    if i<0: samples=samples[-i:];i=0
    n=min(len(samples),N-i)
    if n<=0:return
    track[i:i+n,0]+=samples[:n]*np.sqrt((1-pan)/2)
    track[i:i+n,1]+=samples[:n]*np.sqrt((1+pan)/2)

def noise(d, f, amp, decay=4.8):
    t=time(d)
    x=band(rng.standard_normal(len(t)),f)
    return norm(x * np.maximum(0,np.minimum(1,t*82)) * np.exp(-t*decay/max(.08,d)),amp)

def knock(when,amp=.13,pan=0,wet=False):
    d=.62 if wet else .28
    t=time(d)
    damp=np.minimum(t*97,1)*np.exp(-t*(9 if wet else 17))
    roll=np.sin(2*np.pi*(66*t+18*(1-np.exp(-11*t))/11))*.78
    fuzz=noise(d,[350,4000 if wet else 1800],.42,3.4)
    if when>21.6:
        # A heel, an irregular sole drag, the toe and a separate water tail.
        put(fx,when-.04,noise(.12,[214,1335],amp*.15,2),pan)
        put(fx,when,(roll*damp*.47+fuzz*.81)*amp,pan)
        put(fx,when+.083,noise(.13,[95,690],amp*.49,3.4),pan)
        if wet:
            put(fx,when+.047,noise(.28,[1523,5310],amp*.285,3.7)*(.53+.47*np.sin(np.arange(6720)*.0067)),pan)
    else:put(fx,when,(roll*damp+fuzz)*amp*.77,pan)

def string(when,hz,amp,pan=0,d=4):
    t=time(d)
    q=np.zeros_like(t)
    for ratio,m in [(1,1),(2.005,.42),(3.002,.152),(4.04,.084),(5.13,.045)]:
        q+=m*np.sin(2*np.pi*(hz*ratio*t+.43*np.sin(2*np.pi*2.1*t)))*np.exp(-t*(1.13+ratio*.18))
    q*=np.minimum(1,t*72)
    put(score,when,q*amp,pan)
    put(score,when+.14,q*.16*amp,-pan)
    put(score,when+.31,q*.09*amp,pan)

# Interior engine and rain bridge. In the yard the same rain opens up in stereo.
rain=decode(GAME/'art'/'rain.ogg', 'highpass=f=175,lowpass=f=8700')
r=np.resize(rain,N)
outside=smooth((scene_t-(starts['step']-.68))/1.25)
ending=smooth((duration-scene_t)/.12)
rain_inside=band(r,1300,'lowpass')*.12
fx[:,0]+=(rain_inside*(1-outside)+r*outside*.215)*ending
fx[:,1]+=(rain_inside*(1-outside)+np.roll(r,458)*outside*.211)*ending
engine_stop=starts['front']+4.61
inside=.029*room(.12,.38,engine_stop+1.26)
phase=2*np.pi*(50.7*scene_t+3.7*np.sin(scene_t*.55)+.58*np.sin(scene_t*2.6))
fx+=((np.sin(phase)+.37*np.sin(2*phase+.7))*inside)[:,None] * np.array([.85,1.0])
for shot,times,amps in [
    ('phone',[.25,2.14],[.07,.08]),('back',[.48,1.55,2.43,3.68],[.10,.085,.1,.095]),
    ('front',[.37,1.33,2.51,3.68,4.55],[.08,.085,.095,.105,.14]),
    ('aisle',[.33,1.02,1.76,2.44,3.21],[.10,.104,.112,.118,.116]),
    ('step',[.30,1.18,2.24],[.117,.133,.155]),('gate',[.40,1.08,1.77,2.45],[.145,.115,.096,.087])]:
    for j,(offset,a) in enumerate(zip(times,amps)):knock(starts[shot]+offset,a,(-1)**j*.19,wet=shot in ('step','gate') and (offset>1.7 or shot=='gate'))
put(fx,engine_stop+.01,noise(1.38,[390,2200],.088,2.1),.18)
knock(engine_stop+.56,.097,-.22)
put(fx,starts['aisle']+1.38,noise(1.21,[420,4350],.074,2.14),-.22)
put(fx,starts['phone']+.22,noise(.37,[150,990],.092,5),.31)
# Door motor and latch, then a soft shoe scuff and the displaced water.
put(fx,24.82,noise(.21,[102,1210],.085),.4)
put(fx,25.06,noise(.52,[240,1590],.045,2),.34)
put(fx,27.54,noise(.26,[108,1003],.050,2),-.17)
put(fx,27.64,noise(.46,[840,4880],.098,3.5),.21)
put(fx,27.71,noise(.54,[1610,6400],.046,3.1),-.22)
for j,z in enumerate([1.41,1.86,2.91,3.43]):
    put(fx,starts['cat']+z,noise(.4,[93,1330],.062,.94),(.2 if j%2 else -.11))
meow_file=args.takes/'meow.ogg'
if not meow_file.is_file():
    raise FileNotFoundError("Add the license-verified meow.ogg to the takes directory")
meow=decode(meow_file,'highpass=f=172,lowpass=f=4200,afftdn=nf=-29:nr=16')
meow=np.interp(np.arange(0,len(meow),.67),np.arange(len(meow)),meow)
mt=np.arange(len(meow))/SR
meow=meow*smooth(mt/.062)*smooth((.89-mt)/.31)
meow_start=starts['cat']+.40
put(fx,meow_start,norm(meow,.159),-.12)
purr_t=time(2.62)
purr=(.38+.62*np.sin(2*np.pi*26*purr_t)) * band(rng.standard_normal(len(purr_t)),[48,278])
purr*=smooth(purr_t/.37)*smooth((2.60-purr_t)/.67)
put(fx,starts['cat']+1.65,norm(purr,.061),-.15)
# The phone's bright little promo jingle is inside the story, not the score.
# Its small filtered speaker remains audible off-camera until the engine stops.
for i,n in enumerate((659.25,783.99,880,783.99,659.25,587.33,523.25,587.33)):
    for loop in (0.,5.65,11.3,16.95):
        at=.18 + loop + i*.60
        t=time(1.24)
        tone=(np.sin(2*np.pi*n*t)+.22*np.sin(4*np.pi*n*t))*np.minimum(1,t*173)*np.exp(-t*5.9)
        put(phone,at,.049*tone,.17)
# Back-pocket fabric and the quiet around the first outdoor greeting.
put(fx,starts['aisle']+.13,noise(.51,[325,2640],.086,2.9),.29)
# Original, sparse score: a cold fifth at arrival, answered by uneven plucks.
for start, hz, a, pan in [(0.2,131,.044,-.32),(3.21,196,.031,.27),(7.79,147,.032,-.17),(12.51,196,.032,.23),(16.45,131,.033,-.17),
          (18.4,196,.039,.22),(21.30,220,.024,-.12),(24.65,123.47,.029,-.26)]:
    string(start,hz,a,pan)
for start,end,hz,a,p in [(0,10.1,65.4,.025,-.2),(8.7,20.9,73.42,.026,.18),(17.4,24.6,98,.025,.31),(19.2,23.1,69.3,.015,-.28),(27.9,33.68,61.7,.014,.14)]:
    t=time(end-start);n=len(t)
    bow=(np.sin(2*np.pi*hz*t+.32*np.sin(2*np.pi*.3*t))+.23*np.sin(4*np.pi*hz*t+.12*np.sin(3*t)))
    bow*=smooth(t/min(2.2,n/SR*.33))*smooth((n/SR-t)/min(2.8,n/SR*.4))
    put(score,start,bow*a*.66,p)


# Rub of the blades at each reversal, a distant bronze chime and drops hitting paper.
for at,pan in [(16.63,-.26),(17.73,.29),(18.82,-.27),(19.91,.21),(20.99,-.21)]:
    sw=noise(.68,[330,1960],.064,1.1)
    put(fx,at,sw*np.sin(np.linspace(0,np.pi,len(sw))),pan)
    put(fx,at+.53,noise(.079,[115,556],.048),pan)
for f,a in [(713,.013),(1150.4,.0055),(1757,.003)]:
    t=time(2.81)
    put(fx,25.13,np.sin(2*np.pi*f*t)*a*np.exp(-1.72*t)*smooth(t/.033),-.54)
for when in rng.uniform(28.27,35.55,245):
    t=time(.055)
    k=.014*(1-.72*smooth((when-34.57)/.92))
    drop=noise(.05,[1200,6800],k)+np.sin(2*np.pi*rng.uniform(329,770)*t[:1200])*np.exp(-t[:1200]*108)*k*.6
    put(fx,when,drop,rng.uniform(-.93,.93))
for when in (35.30,35.98,36.67,37.35):
    put(fx,when+.02,noise(.15,[121,3240],.055,3),.15)
put(phone,21.43,noise(.164,[1540,5540],.118,1.82),.23)
phone[:,0]*=1-.86*room(21.466,.007,21.507)
phone[:,1]*=1-.86*room(21.466,.007,21.507)

cues=[]
for sh in shots:
    for a,b,person,words,key in sh['lines']:
        cues.append((round(starts[sh['id']]+a,2),round(starts[sh['id']]+b,2),words,key))
cues+=promo
dry=[]; events={}; lip=[]
for a,b,words,key in cues:
    advert=key.startswith('AD')
    a+={'LIN_01':.21,'AD_05':.404,'AD_03':.12}.get(key,0.)
    keeper=key.startswith('AUNT')
    src=decode(args.takes/(key+'.wav'),'highpass=f=80')
    peak=np.max(abs(src))
    if peak<.001:raise ValueError(key+' silent')
    bounds=np.flatnonzero(abs(src)>peak*.014)
    left=max(0,bounds[0]-240); right=min(len(src),bounds[-1]+420)
    x=src[left:right].copy()
    if len(x)>round((b-a)*SR):raise ValueError((key,'record shorter',len(x)/SR,b-a))
    x[:160]*=smooth(np.arange(160)/160)
    x[-285:]*=smooth(np.arange(285)[::-1]/285)
    dry.extend([norm(x,.75),np.zeros(round(SR*.36))])
    voiced=np.flatnonzero(abs(x)>peak*.025)
    events[key]=[round(a+voiced[0]/SR,3),round(a+voiced[-1]/SR,3)]
    print(key,*events[key],words)
    if keeper:
        levels=np.array([np.sqrt(np.mean(t*t)) for t in np.array_split(x,round(len(x)/SR*30))])
        lip=np.round(np.clip(levels/np.percentile(levels,88),0,1),2).tolist()
    # Tame only peaks. Preserve the breaths and the timing of the entire take.
    x=band(x,[325,4180] if advert else [88,8200])
    scale=np.percentile(np.abs(x),99.25)
    x=np.tanh(x/scale*.73)*(.363 if advert else .55 if keeper else .58)
    dest=phone if advert else aunt if keeper else lin
    put(dest,a,x,.19 if advert else .071 if keeper else -.035)
    reflections=[(.037,.092,-.48),(.082,.079,.48),(.144,.035,-.28)] if keeper else [(.024,.129,-.26)] if advert else [(.018,.061,.38),(.031,.039,-.17)]
    for dt,gain,pan in reflections:
        put(dest,a+dt,band(x,3180,'lowpass')*gain,pan)
    if not advert:
        cue=smooth((scene_t-a+.124)/.124)*smooth((b+.294-scene_t)/.294)
        duck=np.minimum(duck,1-.27*cue)
        phone_dialogue=np.minimum(phone_dialogue,1-.604*cue)
away=smooth((scene_t-4.17)/3.9)
for j in range(2):
    phone[:,j]=phone[:,j]*(1-away*.62)+band(phone[:,j],2540,'lowpass')*away*.62
phone*=((1-.29*away)*phone_dialogue*.68*smooth((21.6-scene_t)/.029))[:,None]
ambient=(score*duck[:,None]+fx*np.maximum(.84,duck)[:,None])*ending[:,None]
m=lin+aunt+ambient+phone
gain=min(1.52,.86/np.max(abs(m)))
m*=gain
if args.stems:
    from scipy.io.wavfile import write
    args.stems.mkdir(exist_ok=True,parents=True)
    for label,track in [('Lin',lin),('Cheng',aunt),('Phone',phone),('Ambience',ambient),('Mix',m),('Audition',np.concatenate(dry))]:
        write(str(args.stems/(label+'.wav')),SR,(np.clip(track*(1 if label in ['Mix','Audition'] else gain),-1,1)*32767).astype('<i2'))
    (args.stems/'cues.json').write_text(json.dumps(events,indent=2))
data=(np.clip(m,-1,1)*32767).astype('<i2').tobytes()
subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','2','-i','-',
                '-map_metadata','-1','-c:a','libmp3lame','-b:a','128k',str(args.mp3)],input=data,check=True)
if args.embed:
    mp3=base64.b64encode(args.mp3.read_bytes()).decode()
    (GAME/'nightbus-mix.js').write_text('// Original prologue mix. See VOICE-CREDITS.txt. Embedded for file:// playback.\n'
        +f'globalThis.LingfoNightBusMouth={json.dumps(lip)};\nglobalThis.LingfoNightBusMix="{mp3}";\n')
print(f'Length: {duration:.2f}s')
