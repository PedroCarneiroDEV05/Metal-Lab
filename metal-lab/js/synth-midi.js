
(function(g){
 const freq=n=>440*Math.pow(2,(n-69)/12);
 const INST={piano:'Piano',organ:'Órgão',guitar:'Guitarra distorcida',bass:'Baixo',synth:'Sintetizador',drums:'Bateria'};
 function programToInst(p,drum){
  if(drum)return 'drums';
  if(p>=24&&p<=31)return 'guitar';if(p>=32&&p<=39)return 'bass';
  if(p<=7)return 'piano';if(p>=16&&p<=23)return 'organ';return 'synth';
 }
 function create(ctx){
  const master=ctx.createGain();master.gain.value=0.9;
  const comp=ctx.createDynamicsCompressor(),an=ctx.createAnalyser();an.fftSize=4096;
  master.connect(comp);comp.connect(an);an.connect(ctx.destination);
  const gin=ctx.createGain(),sh=ctx.createWaveShaper(),lp=ctx.createBiquadFilter(),gout=ctx.createGain();
  const cv=new Float32Array(1024);for(let i=0;i<1024;i++)cv[i]=Math.tanh(6*(i/511.5-1));
  sh.curve=cv;lp.type='lowpass';lp.frequency.value=3800;gout.gain.value=0.3;
  gin.connect(sh);sh.connect(lp);lp.connect(gout);gout.connect(master);
  const nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),nd=nb.getChannelData(0);
  for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
  const env=(g,t,pk,a,tc,sus)=>{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk,t+a);g.gain.setTargetAtTime(pk*sus,t+a,tc)};
  let cur=null;
  const noise=(t,dur,type,f,pk,q)=>{const s=ctx.createBufferSource();s.buffer=nb;const fl=ctx.createBiquadFilter();fl.type=type;fl.frequency.value=f;if(q)fl.Q.value=q;
   const gg=ctx.createGain();gg.gain.setValueAtTime(pk,t);gg.gain.exponentialRampToValueAtTime(0.001,t+dur);s.connect(fl);fl.connect(gg);gg.connect(master);s.start(t);s.stop(t+dur+0.02);if(cur)cur.push(s,gg)};
  const tone=(t,f0,f1,dur,pk)=>{const o=ctx.createOscillator(),gg=ctx.createGain();o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur*0.5);
   gg.gain.setValueAtTime(pk,t);gg.gain.exponentialRampToValueAtTime(0.001,t+dur);o.connect(gg);gg.connect(master);o.start(t);o.stop(t+dur+0.02);if(cur)cur.push(o,gg)};
  function drum(p,vel,t){
   const v=0.25+0.75*vel/127,mine=cur=[];
   if(p===35||p===36)tone(t,150,45,0.35,0.9*v);
   else if(p===38||p===40){noise(t,0.2,'bandpass',1800,1.4*v,0.8);tone(t,190,120,0.12,0.5*v)}
   else if(p===46)noise(t,0.35,'highpass',7000,0.8*v);
   else if(p===42||p===44)noise(t,0.06,'highpass',7000,0.9*v);
   else if([49,51,52,55,57].includes(p))noise(t,1.1,'highpass',5000,0.7*v);
   else if([41,43,45,47,48,50].includes(p))tone(t,90+(p-41)*14,50+(p-41)*6,0.4,0.7*v);
   else noise(t,0.08,'highpass',4000,0.3*v);
   cur=null;
   return{off(){},kill(){mine.forEach(n=>{try{if(n.stop)n.stop()}catch(e){}try{n.disconnect()}catch(e){}})}};
  }
  const TRIM={piano:1,organ:0.5,guitar:1,bass:1,synth:0.6};
  function start(inst,p,vel,when){
   when=Math.max(when||0,ctx.currentTime);
   if(inst==='drums')return drum(p,vel,when);
   const f=freq(p),pk=(0.03+0.27*Math.pow(vel/127,1.5))*(TRIM[inst]||1),g=ctx.createGain(),oscs=[];
   const mk=(type,fr,gain,dest,det)=>{const o=ctx.createOscillator();o.type=type;o.frequency.value=fr;if(det)o.detune.value=det;
    if(gain!==1){const x=ctx.createGain();x.gain.value=gain;o.connect(x);x.connect(dest)}else o.connect(dest);o.start(when);oscs.push(o)};
   let a,tc,sus,r;
   if(inst==='piano'){mk('triangle',f,1,g);mk('sine',f*2,0.35,g);mk('sine',f*3,0.12,g);a=0.004;tc=0.45;sus=0.12;r=0.18;g.connect(master)}
   else if(inst==='organ'){mk('sine',f,1,g);mk('sine',f*2,0.5,g);mk('sine',f*3,0.2,g);mk('sine',f*4,0.25,g);a=0.015;tc=0.05;sus=1;r=0.06;g.connect(master)}
   else if(inst==='bass'){const fl=ctx.createBiquadFilter();fl.type='lowpass';fl.frequency.value=700;fl.connect(g);mk('sawtooth',f,0.7,fl);mk('sine',f,0.8,fl);a=0.004;tc=0.6;sus=0.6;r=0.08;g.connect(master)}
   else if(inst==='guitar'){mk('sawtooth',f,1,g,-5);mk('sawtooth',f,1,g,5);a=0.003;tc=1.4;sus=0.55;r=0.1;g.connect(gin)}
   else{const fl=ctx.createBiquadFilter();fl.type='lowpass';fl.frequency.value=2400;fl.Q.value=2;fl.connect(g);mk('sawtooth',f,1,fl,-8);mk('sawtooth',f,1,fl,8);a=0.02;tc=0.8;sus=0.7;r=0.25;g.connect(master)}
   env(g,when,pk,a,tc,sus);
   return{off(t){t=Math.max(t||ctx.currentTime,when+a+0.002);g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,r/3);
    const stop=t+r*2.5;oscs.forEach(o=>{try{o.stop(stop)}catch(e){}})},
    kill(){try{g.disconnect()}catch(e){}oscs.forEach(o=>{try{o.stop()}catch(e){}})}};
  }
  return{start,analyser:an,ctx};
 }
 function scheduleSong(synth,song,o,t0){
  o=o||{};const bpm=o.bpm||song.bpm;
  song.tracks.forEach((tr,i)=>{
   const inst=o.instFor?o.instFor(i):programToInst(tr.program,tr.drum);if(!inst)return;
   tr.notes.forEach(n=>{const t=t0+n.s*60/bpm,v=synth.start(inst,n.p,n.v,t);v.off(t+n.d*60/bpm)});
  });
  return song.len*60/bpm;
 }
 const api={create,scheduleSong,programToInst,INST,freq};
 g.MidiSynth=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
