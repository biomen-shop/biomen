// Loud, layered sounds made in the browser: a body, a bright top, a short echo and a limiter.
window.makeSound=ctx=>{
 const out=ctx.createGain(),lim=ctx.createDynamicsCompressor(),echo=ctx.createDelay(1),fb=ctx.createGain(),wet=ctx.createGain();
 lim.threshold.value=-9;lim.ratio.value=14;lim.attack.value=.002;lim.release.value=.12;
 echo.delayTime.value=.115;fb.gain.value=.28;wet.gain.value=.3;
 const clip=ctx.createWaveShaper(),cv=new Float32Array(2049);for(let i=0;i<2049;i++)cv[i]=.92*Math.tanh((i/1024-1)*1.5);clip.curve=cv;
 out.connect(lim);lim.connect(clip);clip.connect(ctx.destination);echo.connect(fb);fb.connect(echo);echo.connect(wet);wet.connect(lim);
 const env=(g,a,v,d)=>{g.gain.setValueAtTime(.0001,a);g.gain.exponentialRampToValueAtTime(v,a+.008);g.gain.exponentialRampToValueAtTime(.0001,a+d)};
 const tone=(f,t,d,v,type='triangle',to,far)=>{const a=ctx.currentTime+t,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,a);if(to)o.frequency.exponentialRampToValueAtTime(to,a+d*.8);env(g,a,v,d);o.connect(g);g.connect(out);if(far)g.connect(echo);o.start(a);o.stop(a+d+.03)};
 const len=ctx.sampleRate*.6,noise=ctx.createBuffer(1,len,ctx.sampleRate),nd=noise.getChannelData(0);for(let i=0;i<len;i++)nd[i]=Math.random()*2-1;
 const wind=(t,d,v,f1,f2)=>{const a=ctx.currentTime+t,s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noise;b.type='bandpass';b.Q.value=1.4;b.frequency.setValueAtTime(f1,a);b.frequency.exponentialRampToValueAtTime(f2,a+d);env(g,a,v,d);s.connect(b);b.connect(g);g.connect(out);s.start(a);s.stop(a+d+.03)};
 const bell=(f,t,v,d=.5)=>{tone(f,t,d,v,'triangle',0,1);tone(f*2,t,d*.6,v*.45,'sine',0,1);tone(f*3.01,t,d*.25,v*.2,'sine')};
 const kick=(t,v=.9)=>tone(170,t,.24,v,'sine',46);
 let step=0,last=0;
 const S={
  tap(){const n=Date.now();step=n-last<900?(step+1)%6:0;last=n;const f=[523,587,659,784,880,1047][step];tone(f,0,.13,1.5,'triangle',f*1.35);tone(f*2,0,.06,.45,'square')},
  tab(i=0){const f=[392,494,587,740][i]||392;wind(0,.2,1.3,500,3400);tone(f,.03,.22,1,'triangle',f*1.5,1)},
  open(){wind(0,.26,1.8,320,3000);tone(260,0,.24,1.4,'triangle',620)},
  close(){wind(0,.2,1.5,2600,340);tone(560,0,.2,1.3,'triangle',230)},
  ok(){kick(0,.7);bell(659,.02,.5);bell(988,.11,.55,.6)},
  income(){kick(0);[784,988,1175,1568].forEach((f,i)=>bell(f,i*.075,.5,.55));wind(.24,.4,.28,4000,9000);bell(2093,.33,.3,.7)},
  expense(){kick(0,.8);tone(620,.02,.32,.9,'sawtooth',210);wind(.02,.32,.45,2600,280);tone(196,.24,.26,.55,'triangle',150)},
  win(){kick(0);kick(.3);[523,659,784].forEach((f,i)=>bell(f,i*.09,.45,.4));[523,659,784,1047].forEach(f=>bell(f,.32,.34,1.1));wind(.3,.55,.35,1500,9000);bell(1568,.5,.32,.9);bell(2093,.6,.26,1)},
  bad(){kick(0,.8);tone(233,0,.2,.9,'sawtooth',196);tone(175,.17,.34,.55,'sawtooth',110)}
 };
 return{play:(k,...a)=>S[k]?.(...a),volume:v=>{out.gain.value=v;wet.gain.value=.3*v}}};
