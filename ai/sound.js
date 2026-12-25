// Short dry key clicks: a tiny noise tick for the contact, a quick falling body for the "tock". No melody, no echo.
window.makeSound=ctx=>{
 const out=ctx.createGain(),clip=ctx.createWaveShaper(),cv=new Float32Array(2049);for(let i=0;i<2049;i++)cv[i]=.92*Math.tanh((i/1024-1)*1.5);clip.curve=cv;out.connect(clip);clip.connect(ctx.destination);
 const len=Math.ceil(ctx.sampleRate*.05),noise=ctx.createBuffer(1,len,ctx.sampleRate),nd=noise.getChannelData(0);for(let i=0;i<len;i++)nd[i]=Math.random()*2-1;
 // f: body pitch, d: length in seconds, v: loudness, hi: brightness of the tick
 const key=(t,f,d,v,hi=3200)=>{const a=ctx.currentTime+t,k=1+(Math.random()-.5)*.05;
  const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(f*1.7*k,a);o.frequency.exponentialRampToValueAtTime(f*k,a+.012);
  g.gain.setValueAtTime(.0001,a);g.gain.exponentialRampToValueAtTime(v,a+.0015);g.gain.exponentialRampToValueAtTime(.0001,a+d);o.connect(g);g.connect(out);o.start(a);o.stop(a+d+.01);
  const s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),n=ctx.createGain();s.buffer=noise;b.type='bandpass';b.frequency.value=hi*k;b.Q.value=1.1;
  n.gain.setValueAtTime(v*1.3,a);n.gain.exponentialRampToValueAtTime(.0001,a+.014);s.connect(b);b.connect(n);n.connect(out);s.start(a);s.stop(a+.04)};
 const S={
  tap(){key(0,820,.045,.85)},
  tab(i=0){key(0,620+i*70,.055,.95,2600)},
  open(){key(0,520,.05,.8,2200);key(.055,780,.045,.7)},
  close(){key(0,700,.045,.7,2600);key(.055,460,.055,.8,1900)},
  ok(){key(0,700,.05,.9);key(.075,1050,.06,.95,3800)},
  income(){key(0,640,.05,.95);key(.07,900,.05,.95,3600);key(.14,1280,.085,1.05,4400)},
  expense(){key(0,620,.055,1,2200);key(.085,360,.09,1.15,1500)},
  win(){[640,800,1000,1280].forEach((f,i)=>key(i*.062,f,i===3?.11:.05,1,3200+i*400))},
  bad(){key(0,300,.075,1.2,1200);key(.1,300,.085,1.2,1200)}
 };
 return{play:(k,...a)=>S[k]?.(...a),volume:v=>{out.gain.value=v}}};
