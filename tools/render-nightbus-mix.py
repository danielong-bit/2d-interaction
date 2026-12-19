"""Mix the film using original localized WAV dialogue, the repo rain, and authored synth Foley.
Run: python tools/render-nightbus-mix.py /folder/with/9/wav/takes /tmp/film.mp3
Optional --embed writes the MP3 as a self-contained file://-safe script.
Requires Python NumPy/SciPy and FFmpeg. The licensed offline TTS model is not distributed.
"""
from argparse import ArgumentParser
from pathlib import Path
import base64
import json
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt

ROOT = Path(__file__).resolve().parents[1]
GAME = ROOT / 'public' / 'ghost-bridge'
SR = 24000
rng = np.random.default_rng(61219)

parser = ArgumentParser()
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
voices = np.zeros_like(score)
phone = np.zeros_like(score)
duck = np.ones(N, np.float32)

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
    put(fx,when,(roll*damp+fuzz)*amp,pan)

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
outside=smooth((scene_t-(starts['step']+1.65))/.9)
ending=smooth((duration-scene_t)/.83)
rain_inside=band(r,1300,'lowpass')*.12
fx[:,0]+=(rain_inside*(1-outside)+r*outside*.21)*ending
fx[:,1]+=(rain_inside*(1-outside)+np.roll(r,458)*outside*.20)*ending
engine_stop=starts['front']+4.61
inside=.039*room(.12,.38,engine_stop+1.26)
phase=2*np.pi*(50.7*scene_t+3.7*np.sin(scene_t*.55)+.58*np.sin(scene_t*2.6))
fx+=((np.sin(phase)+.37*np.sin(2*phase+.7))*inside)[:,None] * np.array([.85,1.0])
for shot,times,amps in [
    ('phone',[.25,2.14],[.07,.08]),('back',[.48,1.55,2.43,3.68],[.10,.085,.1,.095]),
    ('front',[.37,1.33,2.51,3.68,4.55],[.08,.085,.095,.105,.14]),
    ('aisle',[.33,1.02,1.76,2.44,3.21],[.10,.104,.112,.118,.116]),
    ('step',[.30,1.18,2.24],[.117,.133,.155]),('gate',[.34,1.04,1.83,2.57],[.114,.09,.061,.039])]:
    for j,(offset,a) in enumerate(zip(times,amps)):knock(starts[shot]+offset,a,(-1)**j*.24,wet=shot in ('step','gate') and (offset>1.7 or shot=='gate'))
put(fx,engine_stop-.12,noise(1.18,[440,2550],.19,2.37),.18)
knock(engine_stop+.56,.097,-.22)
put(fx,starts['step']+.25,noise(.72,[1100,6100],.19,2.71),-.22)
put(fx,starts['phone']+.22,noise(.37,[150,990],.092,5),.31)
for j,z in enumerate([1.12,1.98,2.74,3.52]):
    put(fx,starts['cat']+z,noise(.4,[93,1330],.062,.94),(.2 if j%2 else -.11))
meow_file=args.takes/'meow.ogg'
if not meow_file.is_file():
    raise FileNotFoundError("Add the license-verified meow.ogg to the takes directory")
meow=decode(meow_file,'highpass=f=135,lowpass=f=4900,acompressor=threshold=.21:ratio=2')
meow_start=starts['cat']+.40
put(fx,meow_start,norm(meow,.38),-.12)
purr_t=time(2.62)
purr=(.38+.62*np.sin(2*np.pi*26*purr_t)) * band(rng.standard_normal(len(purr_t)),[48,278])
purr*=smooth(purr_t/.37)*smooth((2.60-purr_t)/.67)
put(fx,starts['cat']+1.65,norm(purr,.046),-.15)
# The phone's bright little promo jingle is inside the story, not the score.
# Its small filtered speaker remains audible off-camera until the engine stops.
for i,n in enumerate((659.25,783.99,880,783.99,659.25,587.33,523.25,587.33)):
    for loop in (0.,5.65,11.3,16.95):
        at=.18 + loop + i*.60
        t=time(1.24)
        tone=(np.sin(2*np.pi*n*t)+.22*np.sin(4*np.pi*n*t))*np.minimum(1,t*173)*np.exp(-t*5.9)
        put(phone,at,.088*tone,.23)
# Back-pocket fabric and the quiet around the first outdoor greeting.
put(fx,starts['aisle']+.13,noise(.51,[325,2640],.086,2.9),.29)
# Original, sparse score: a cold fifth at arrival, answered by uneven plucks.
for start, hz, a, pan in [(0.2,131,.044,-.32),(3.21,196,.031,.27),(7.79,147,.032,-.17),(12.51,196,.032,.23),(16.45,131,.033,-.17),
          (18.4,196,.039,.22),(21.30,220,.024,-.12),(24.65,123.47,.029,-.26),(35.07,131,.041,.21),(37.8,98,.028,-.32)]:
    string(start,hz,a,pan)
for start,end,hz,a,p in [(0,10.1,65.4,.025,-.2),(8.7,20.9,73.42,.026,.18),(17.4,24.6,98,.025,.31),(19.2,23.1,69.3,.015,-.28),(27.9,35.5,61.7,.023,.14),(34.9,39.3,65.4,.015,-.11)]:
    t=time(end-start);n=len(t)
    bow=(np.sin(2*np.pi*hz*t+.32*np.sin(2*np.pi*.3*t))+.23*np.sin(4*np.pi*hz*t+.12*np.sin(3*t)))
    bow*=smooth(t/min(2.2,n/SR*.33))*smooth((n/SR-t)/min(2.8,n/SR*.4))
    put(score,start,bow*a,p)

def trim(x):
    rng_x=np.flatnonzero(np.abs(x)>np.max(np.abs(x))*.020)
    if not len(rng_x):raise ValueError("Empty near field dialogue")
    return x[max(0,rng_x[0]-int(.06*SR)):min(len(x),rng_x[-1]+int(.075*SR))]

for shot in shots:
    for a,b,who,_,key in shot['lines']:
        path=args.takes/(key+'.wav')
        is_aunt = who=='程婶'
        voice_filt='highpass=f=110,lowpass=f=6250,acompressor=threshold=.11:ratio=2:attack=7:release=90'
        if is_aunt:voice_filt+=',asetrate=22730,aresample=24000,atempo=1.04'
        x=trim(decode(path,voice_filt))
        limit=b-a-.04
        if len(x)/SR>limit:
            ratio=len(x)/SR/limit*1.009
            x=trim(decode(path,voice_filt+f',atempo={ratio:.6f}'))
        assert len(x)/SR<=b-a+.11, (key,len(x)/SR,b-a)
        t=np.arange(len(x))/SR
        x=norm(x,.62 if is_aunt else .65)*np.minimum(1,t*80)*np.minimum(1,(len(x)/SR-t)*60)
        pos=starts[shot['id']]+a
        put(voices,pos,x,.25 if is_aunt else -.025)
        put(voices,pos+.043,x*(.139 if is_aunt else .07),-.27)
        put(voices,pos+.119,x*(.080 if is_aunt else .035),.25)
        duck-=room(pos-.16,.19,pos+len(x)/SR+.24)*.29
        print(f'{pos:06.2f}–{pos+len(x)/SR:06.2f}s {key}')
for a,b,_,key in promo:
    path=args.takes/(key+'.wav')
    x=trim(decode(path,'highpass=f=460,lowpass=f=3850,acompressor=threshold=.085:ratio=3.7:attack=5:release=85,alimiter=limit=.78:level=0'))
    if len(x)/SR>b-a:
        rate=(len(x)/SR)/(b-a-.065)
        x=trim(decode(path,f'highpass=f=460,lowpass=f=3850,atempo={rate:.5f}'))
    assert len(x)/SR<=b-a+.10, (key,len(x)/SR,b-a)
    t=np.arange(len(x))/SR
    x=norm(x,.39)*np.minimum(1,t*65)*np.minimum(1,(len(x)/SR-t)*68)
    put(phone,a,x,.27);put(phone,a+.055,x*.13,-.27)
    print(f'{a:06.2f}–{a+len(x)/SR:06.2f}s {key} (phone)')
phone_position=(1-.62*smooth((scene_t-3.95)/3.62))*(1-.58*smooth((scene_t-19.9)/2.59))
phone_position*=smooth((starts['aisle']+.48-scene_t)/.76)
# Duck the phone, but do not cut it, whenever Xiaozhan says something.
phone_gain=phone_position*np.maximum(.48,(duck-.66)*2.35)
m=voices+(score*duck[:,None])+(fx*np.maximum(.75,duck)[:,None])+(phone*phone_gain[:,None])
m=m*ending[:,None]
m = norm(m,.89)
data=(np.clip(m,-1,1)*32767).astype('<i2').tobytes()
subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','2','-i','-',
                '-map_metadata','-1','-c:a','libmp3lame','-b:a','64k',str(args.mp3)],input=data,check=True)
if args.embed:
    mp3=base64.b64encode(args.mp3.read_bytes()).decode()
    (GAME/'nightbus-mix.js').write_text('// Original prologue mix. See VOICE-CREDITS.txt. Embedded for file:// playback.\n'
        +f'globalThis.LingfoNightBusMix="{mp3}";\n')
print(f'Length: {duration:.2f}s')
