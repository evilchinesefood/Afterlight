"""Afterlight • Channel 08. Original 120 BPM cue with a synthesized ensemble.
Run python tools/score.py [destination.wav] using NumPy, SciPy and FFmpeg.
Every instrument, room impulse, sound and musical part is created here.
"""
import numpy as np
from scipy import signal as dsp
from scipy.io import wavfile
from pathlib import Path
import os, sys, subprocess, tempfile, json

S = 48000
R = np.random.default_rng(81123)
tau = np.pi * 2
N = 36 * S
out, hall, tape = (np.zeros((N, 2)) for _ in range(3))
def clock(d): return np.arange(round(d*S))/S
def hz(key): return 440 * 2**((key-69)/12)
def ramp(t, d):
    a = np.clip(t/d, 0, 1)
    return a*a*(3-2*a)
def shade(x, lo, hi, order=2):
    return dsp.sosfilt(dsp.butter(order, (lo, hi), fs=S, btype='bandpass', output='sos'), x)
def wind(t, lo, hi):
    x = shade(R.normal(size=len(t)), lo, hi)
    return x/x.std()
def send(start, x, level, pan=0, wet=.27, echo=0):
    i = int(round(start*S))
    end = min(N,i+len(x))
    y = x[max(-i,0):end-i,None] * level * np.sqrt([[1-pan, 1+pan]])
    out[max(0,i):end] += y
    if wet: hall[max(0,i):end] += y*wet
    if echo: tape[max(0,i):end] += y*echo
def felt(at, key, gain=.07, pan=0, damp=1.0, echo=.46):
    # Two slightly detuned sets of tines and a short hammer resonance.
    t = clock(3.7*damp)
    f = hz(key)
    tone = np.zeros_like(t)
    for n, vol in [(1,.91),(2,.44),(3,.17),(4,.24),(5,.072),(6,.06),(7,.04),(9,.023)]:
        p = tau*f*n*(1+.00019*n**2)*(t+.00009*np.sin(17.7*t))
        env = np.exp(-t*(.78+.61*n+.22*(key-65)/12)/damp)
        tone += (np.sin(p)+.6*np.sin(1.0019*p+.13))*.62*vol*env
    tone += (.12*wind(t,480,3800)+.44*np.sin(tau*.485*f*t))*np.exp(-65*t)
    send(at,tone*ramp(t,.005)*ramp(t[-1]-t,.086),gain,pan,.86,echo)
def ensemble(at, keys, length, gain, width=.76, bright=1, attack=.7, release=.9):
    # Pitch drift and bow noise are independent for every desk.
    for n,key in enumerate(keys):
        f = hz(key)
        t = clock(length+release)
        gate = ramp(t,attack) * ramp(t[-1]-t,release+.13)
        dyn = gate*(.76+.18*np.sin(tau*t*.35+R.random()*tau)+.06*np.sin(t*7+R.random()*tau))
        for i in range(4):
            pitch = f*(1+R.uniform(-.0048,.0048))
            wobble = R.uniform(.0002,.0007)*np.sin(tau*t*R.uniform(.23,.48)+tau*R.random())
            vib = R.uniform(.00006,.00015)*np.sin(tau*t*R.uniform(4.3,5.6)+tau*R.random())
            ph = pitch*(t+wobble+vib)+R.random()
            # Bend the saw wave and blend a low sine to round off each bow.
            x = 1-2*(ph%1)
            x = shade(.8*x + .37*np.sin(tau*ph), max(50,f*.68), min(3600, f*2.8+620*bright), 3)
            x += .021*wind(t,520,1700)
            pan = width*((-1)**(i+n))*(.63+.33*R.random())
            send(at+R.random()*.055,x*dyn,gain*.33,pan,.68)
def low(at, key, length, gain, drive=1):
    t = clock(length+.6)
    f=hz(key)
    env=(.68+.32*ramp(t,.75))*ramp(t,.125)*ramp(t[-1]-t,.71)
    p=tau*f*(t+.0008*np.sin(3*t))
    x = np.sin(p)+.5*np.sin(p*2)+.18*np.sin(p*3.01)
    x += .24*np.sin(p*1.995)
    x = np.tanh(x*(1.1+drive*env))
    send(at, shade(x*env,27,440),gain,0,.08)
def pulse(at, key, gain, length=.32, pan=0):
    t = clock(length+.07)
    f=hz(key)
    p=tau*f*(t+.00054*(1-np.exp(-57*t)))
    amp=ramp(t,.019)*ramp(t[-1]-t,.14)*np.exp(-4*t)
    x=np.tanh((np.sin(p)+.54*np.sin(2*p)+.23*np.sin(3*p+.14)+.12*np.sin(5*p))*(1.7+np.exp(-17*t)))
    x += .15*wind(t,300,1500)*np.exp(-23*t)
    send(at,shade(x,32,1350)*amp,gain,pan,.19)
def drum(at, gain, root=47, big=False, pan=0):
    # Skin pitch settles into the pitched shell. The low tail stays mono.
    t=clock(2.35 if big else 1.1)
    p=tau*root*(t+.031*(1-np.exp(-45*t))+.0033*(1-np.exp(-510*t)))
    body=np.sin(p)*np.exp(-(3.3 if big else 6.8)*t)
    body+=.54*np.sin(1.59*p)*np.exp(-11*t)+.26*np.sin(2.18*p)*np.exp(-19*t)
    body+=.21*wind(t,75,360)*np.exp(-12*t)+.14*wind(t,700,3800)*np.exp(-55*t)
    send(at,body*ramp(t,.0019)*ramp(t[-1]-t,.13),gain,pan,.45 if big else .24)
    if big:
        for side in [-1,1]:
            x=wind(t,70,950)*.33+wind(t,450,5500)*.105
            send(at+.012*R.random(),x*np.exp(-3.6*t)*ramp(t,.012),gain*.51,side*.66,.71)
def rattle(at,gain,pan):
    t=clock(.24)
    f=R.uniform(370,480)
    x=.6*wind(t,850,4510)+.28*np.sin(tau*f*t)+.5*np.sin(tau*f*1.794*t)
    send(at,x*np.exp(-32*t)*ramp(t,.002),gain,pan,.42,.18)
def whoosh(end,length,gain,rise=True):
    t=clock(length)
    for side in [-1,1]:
        u=t/length
        if not rise: u=1-u
        env=u**2.4*ramp(1-u,.055)
        x=wind(t,80,560)+.32*wind(t,660,4800)*u+.06*wind(t,2000,9600)
        send(end-length,env*x,gain,side*.65,.62)
def radio(at,dur,gain):
    t=clock(dur)
    flutter=1+.3*np.sin(tau*t*27)+.2*np.sin(tau*t*16.7)
    carrier=np.sin(tau*810*t+2.7*np.sin(t*10.8)+.84*np.sin(t*52.2))
    x=wind(t,1130,4100)*.29+carrier*ramp(np.sin(17*t),.73)*.55
    x+=wind(t,520,1840)*.35
    x*=flutter*ramp(t,.08)*ramp(t[-1]-t,.33)
    send(at,x,gain,-.23,.49,.75)
    for i in range(20):
        t=clock(R.uniform(.009,.047))
        send(at+R.random()*dur,wind(t,420,5800)*ramp(t,.001)*ramp(t[-1]-t,.015),gain*R.random()*1.35,R.uniform(-.5,.5),.21,.22)

# D minor. The four falling notes are recalled on the same channel at the relay.
for at,key,d,g in [(0,26,4,.102),(4,22,4,.119),(8,26,4,.09),(12,22,4,.091),
        (16,29,2,.112),(18,24,2,.106),(20,26,2,.126),(22,25,1.69,.126),
        (24,22,3.91,.071),(28,24,2,.092),(30,21,2,.128),(32,26,2.85,.135)]:
    low(at,key,d,g)
for at,keys,d,g in [
 (0,[50,57,64,65],4,.049),(4,[46,53,57,64],4,.052),
 (8,[50,57,65],4,.043),(12,[46,53,62,69],4,.052),
 (16,[41,53,60,65,69],2,.062),(18,[48,55,62,64,67],2,.06),
 (20,[50,57,64,65,69],2,.068),(22,[49,55,58,64],1.58,.067),
 (23.95,[46,53,57,62,65],4,.049),(28,[48,55,62,64,67],2,.058),
 (30,[45,52,58,61,69],1.8,.074),(32,[38,50,57,62,64,69],1.88,.06)]:
    ensemble(at-.17,keys,d+.15,g,bright=1.55 if 16<=at<24 or at>=30 else .68,
             attack=.27 if at in [0,16,20,32] else .61,release=.41 if at==22 else 1.22)

for at,key,v in [
 (.12,69,1),(1,65,.89),(1.75,64,.96),(2.49,62,1.08),
 (4,57,.83),(5,65,.8),(6.25,64,.77),(6.99,57,.66),
 (8,69,.9),(9,65,.77),(9.75,64,.7),(10.5,62,.96),
 (12,57,.85),(12.75,65,.72),(13.5,69,.8),(14.5,72,.84),(15.45,69,.48),
 (16,77,.88),(16.99,72,.72),(18,76,.79),(19.49,72,.62),(20,74,.93),(21.5,69,.72),(22,73,.91),
 (24.11,69,1.1),(24.15,57,.7),(25.02,65,1),(25.77,64,.88),(26.52,62,1.09),
 (27.51,57,.77),(28.03,67,.96),(28.76,72,.72),(29.51,76,.83),(30,73,.91),(31,69,.75),
 (32.08,62,.9),(32.12,74,.85),(33.01,69,.7),(33.73,64,.42)]:
    felt(at,key,.079*v, R.uniform(-.35,.35), 1.12 if at>=24 else .93)
for n in [0,1,2,3]:
    felt(24.1+n*.834, [81,77,76,74][n],.016,.63,.75,.8)

# A muted motor starts in the weather, then turns into moving low strings.
for bar,root in [(2,34),(3,34),(4,38),(5,38),(6,34),(7,34),(8,41),(9,36),(10,38),(11,37),(14,36),(15,33)]:
    base=bar*2
    for k in range(8):
        if bar<4 and k not in (0,3,4): continue
        if bar in (11,15) and k>5: break
        f=root+[0,12,7,0,0,12,7,12][k]
        strength=[1,.34,.54,.67,.83,.33,.69,.47][k]
        pulse(base+.25*k,f,(.055 if bar<8 else .087)*strength,.32 if k%2==0 else .2,R.uniform(-.23,.23))
        if 4<=bar<=11 or bar==15:
            rattle(base+.25*k+.009,.013*(1 if bar<8 else 1.52)*strength,(-1)**k*.44)
    if 8<=bar<=11 or bar==15:
        for k in [0,3,4,6]:
            if bar in (11,15) and k>5: break
            ensemble(base+.25*k-.012,[root+12,root+19],.105,.045,bright=1.9,attack=.035,release=.16)
for at,g,f in [(0,.11,45),(4,.236,44),(8,.184,48),(12,.164,44),(16,.26,41),
               (18,.19,48),(20,.259,48),(22,.21,46),(28,.13,49),(30,.245,54),(32,.31,42)]:
    drum(at,g,f,True)
for at in [4.73,5.52,6.97,7.68,8.72,9,10,10.74,11.49,12.75,13.99,14.76,15.27,15.50,
           16.75,17.24,17.49,18.74,19,19.52,19.75,20.5,20.74,21.5,21.74,22.75,23,28.75,29.51,
           30.5,30.75,31,31.24]:
    drum(at,.088 if at<16 else .137, R.uniform(67,96),False,R.uniform(-.4,.4))
for at,d,g in [(4,2,.033),(8,1.2,.023),(12,1,.022),(16,2.85,.047),(20,1.62,.04),
               (23.78,1.38,.044),(28,.92,.021),(30,1.37,.038),(31.96,1.54,.055)]:
    whoosh(at,d,g)
whoosh(2.6,2.6,.017,False)
whoosh(35.44,3.44,.023,False)
radio(.13,1.36,.012)
radio(23.77,2.64,.016)
radio(32.86,2.26,.012)
# A ghost of the last three notes hangs in the radio band.
for at,key in [(33.03,81),(33.5,77),(34.23,76)]:
    felt(at,key,.013,.25,.52,.72)

# Dark, irregular stereo room with cross-channel early reflections and tape repeats.
for i in range(2):
    t=clock(3.9)
    ir=wind(t,110,4700)*np.exp(-2.02*t)*ramp(t-.021,.065)
    ir=ir/np.linalg.norm(ir)*.57
    for dt,g in [(.021,.12),(.042,-.11),(.057,.18),(.081,.11),(.124,-.08)]:
        ir[round(S*(dt+.004*R.random()))]+=g
    out[:,i]+=dsp.oaconvolve(hall[:,i]*.7+hall[:,1-i]*.3,ir)[:N]
    for k in range(1,7):
        offset=round(S*(k*.375+.009*i))
        out[offset:,i]+=shade(tape[:-offset,(i+k)%2],390,3400)*.62**k
    out[:,i]=shade(out[:,i],27,15400,2)
out=np.tanh(out*1.6)/1.6
t=clock(36)
out*=(ramp(t,.007)*ramp(36-t,1.1))[:,None]
dest=Path(sys.argv[1]) if len(sys.argv)>1 else Path('/tmp/afterlight-score.wav')
with tempfile.TemporaryDirectory() as folder:
    fn=Path(folder)/'mix.wav'
    wavfile.write(fn,S,out.astype('float32'))
    report=subprocess.run(['ffmpeg','-hide_banner','-i',str(fn),'-af','loudnorm=I=-19:TP=-2.5:print_format=json','-f','null','-'],capture_output=True,text=True,check=True).stderr
    stats=json.loads(report[report.rfind('{'):report.rfind('}')+1])
gain=min(-19-float(stats['input_i']),-2.5-float(stats['input_tp']))
out*=10**(gain/20)
print('Integrated LUFS',float(stats['input_i'])+gain,'peak dBTP',float(stats['input_tp'])+gain)
print('2 second RMS',np.round(10*np.log10((out**2).reshape((18,-1)).mean(axis=1)),1))
wavfile.write(dest,S,np.rint(out*32767).astype('int16'))
