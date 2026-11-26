window.AudioEngine=(function(){
 const BASE=44100;
 async function renderRiff(){
  const Off=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  const ctx=new Off(1,BASE*8,BASE),syn=MidiSynth.create(ctx);
  const g=[],b=[],d=[],l=[],roots=[40,40,43,45];
  for(let bar=0;bar<4;bar++){const r=roots[bar];
   for(let beat=0;beat<4;beat++){const s0=bar*4+beat;
    [[0,0.25,110],[0.5,0.2,100],[0.75,0.2,100]].forEach(([o,du,v])=>[r,r+7,r+12].forEach(p=>g.push({p,s:s0+o,d:du,v})));
    [0,0.5].forEach(o=>b.push({p:r-12,s:s0+o,d:0.45,v:100}));
    d.push({p:42,s:s0,d:0.1,v:80},{p:42,s:s0+0.5,d:0.1,v:70});
    if(beat===0||beat===2)d.push({p:36,s:s0,d:0.1,v:115});
    if(beat===1||beat===3)d.push({p:38,s:s0,d:0.1,v:110});
   }}
  d.push({p:49,s:0,d:0.1,v:100},{p:49,s:8,d:0.1,v:100});
  [76,79,83,81,79,76,74,76].forEach((p,i)=>l.push({p,s:8+i,d:0.9,v:90}));
  MidiSynth.scheduleSong(syn,{bpm:120,len:16,tracks:[{notes:g},{notes:b},{notes:d},{notes:l}]},{instFor:i=>['guitar','bass','drums','synth'][i]},0);
  const x=Float32Array.from((await ctx.startRendering()).getChannelData(0));
  let pk=0;for(let i=0;i<x.length;i++)pk=Math.max(pk,Math.abs(x[i]));
  const k=.9/(pk||1);for(let i=0;i<x.length;i++)x[i]*=k;
  return x;
 }
 const DRUM_PADS=[
  {id:'kick',name:'Bumbo',key:'1',midi:36,desc:'Grave e encorpado (40–150 Hz)'},
  {id:'snare',name:'Caixa',key:'2',midi:38,desc:'Corpo médio + esteira ruidosa'},
  {id:'ch',name:'Chimbal fechado',key:'3',midi:42,desc:'Agudo curto (> 7 kHz)'},
  {id:'oh',name:'Chimbal aberto',key:'4',midi:46,desc:'Agudo sustentado'},
  {id:'crash',name:'Prato (Crash)',key:'5',midi:49,desc:'Explosão metálica longa'}
 ];
 function drumKit(ctx,dest){
  const sr=ctx.sampleRate,nb=ctx.createBuffer(1,sr*2,sr),nd=nb.getChannelData(0);
  for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
  const playNoise=(t,dur,type,freq,pk,q)=>{
   const s=ctx.createBufferSource();s.buffer=nb;
   const f=ctx.createBiquadFilter();f.type=type;f.frequency.setValueAtTime(freq,t);if(q)f.Q.setValueAtTime(q,t);
   const g=ctx.createGain();g.gain.setValueAtTime(Math.max(0.0001,pk),t);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
   s.connect(f);f.connect(g);g.connect(dest);s.start(t);s.stop(t+dur+0.02);
  };
  const playTone=(t,f0,f1,pitchDur,ampDur,pk,type)=>{
   const o=ctx.createOscillator(),g=ctx.createGain();o.type=type||'sine';
   o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+pitchDur);
   g.gain.setValueAtTime(Math.max(0.0001,pk),t);g.gain.exponentialRampToValueAtTime(0.0001,t+ampDur);
   o.connect(g);g.connect(dest);o.start(t);o.stop(t+ampDur+0.02);
  };
  return function hit(id,when,vel){
   const t=Math.max(when||0,ctx.currentTime),v=vel==null?1:vel;
   if(id==='kick'){playTone(t,155,42,0.065,0.34,0.95*v,'sine');playNoise(t,0.018,'bandpass',1800,0.28*v,1.2)}
   else if(id==='snare'){playTone(t,200,115,0.05,0.14,0.52*v,'triangle');playNoise(t,0.22,'highpass',1700,0.68*v,0.7)}
   else if(id==='ch'){playNoise(t,0.065,'highpass',7500,0.52*v,0.8)}
   else if(id==='oh'){playNoise(t,0.42,'highpass',6800,0.48*v,0.7)}
   else if(id==='crash'){playNoise(t,1.15,'bandpass',5200,0.55*v,0.5);playNoise(t,0.95,'highpass',8200,0.42*v,0.7)}
  };
 }
 async function renderDrums(){
  const Off=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  const ctx=new Off(1,BASE*8,BASE),hit=drumKit(ctx,ctx.destination),step=60/120/4;
  for(let bar=0;bar<4;bar++){
   const b0=bar*16;
   for(let s=0;s<16;s++){
    const t=(b0+s)*step;
    if(s===0||s===6||s===8||s===10||(bar===3&&s===14))hit('kick',t,0.95);
    if(s===4||s===12||(bar===3&&s===15))hit('snare',t,0.92);
    if(s===0&&bar%2===0)hit('crash',t,0.8);
    else if(s===14&&bar===1)hit('oh',t,0.75);
    else if(s%2===0)hit('ch',t,s%4===0?0.75:0.55);
   }
  }
  const x=Float32Array.from((await ctx.startRendering()).getChannelData(0));
  let pk=0;for(let i=0;i<x.length;i++)pk=Math.max(pk,Math.abs(x[i]));
  const k=.9/(pk||1);for(let i=0;i<x.length;i++)x[i]*=k;
  return x;
 }
 function create(){
  const AC=window.AudioContext||window.webkitAudioContext;let ctx=null,out=null,an=null;
  function ensure(){
   if(!AC)return false;
   if(!ctx){try{ctx=new AC({sampleRate:BASE})}catch(e){ctx=new AC()}
    out=ctx.createGain();an=ctx.createAnalyser();an.fftSize=4096;out.connect(an);an.connect(ctx.destination)}
   if(ctx.state==='suspended')ctx.resume();return true;
  }
  function player(){
   const tr={};let sel=null,playing=false,t0=0,off0=0,dur=0;
   const mkbuf=x=>{const b=ctx.createBuffer(1,x.length,BASE);b.copyToChannel(x,0);return b};
   function start(id,when,offset){const t=tr[id],s=ctx.createBufferSource(),sg=ctx.createGain();
    s.buffer=t.buf;s.loop=true;s.connect(sg);sg.connect(t.g);s.start(when,offset%t.buf.duration);t.src=s;t.sg=sg}
   function kill(t,when,f){if(!t.src)return;try{t.sg.gain.setValueAtTime(1,when);t.sg.gain.linearRampToValueAtTime(0,when+f);t.src.stop(when+f+.01)}catch(e){}t.src=null;t.sg=null}
   const pos=()=>playing&&dur?(((off0+(ctx.currentTime-t0))%dur)+dur)%dur:off0;
   return{set(id,x){const b=mkbuf(x);if(!tr[id]){tr[id]={g:ctx.createGain(),buf:b};tr[id].g.gain.value=id===sel?1:0;tr[id].g.connect(out)}else tr[id].buf=b;dur=tr[Object.keys(tr)[0]].buf.duration;if(playing){const w=ctx.currentTime+.02;kill(tr[id],w,.01);start(id,w,pos()+.02)}},
    select(id){sel=id;Object.keys(tr).forEach(k=>tr[k].g.gain.setTargetAtTime(k===id?1:0,ctx.currentTime,.008))},
    play(offset){this.stop();off0=offset||0;t0=ctx.currentTime+.05;Object.keys(tr).forEach(k=>{tr[k].g.gain.cancelScheduledValues(ctx.currentTime);tr[k].g.gain.setValueAtTime(k===sel?1:0,t0);start(k,t0,off0)});playing=true},
    stop(){if(!playing)return;off0=pos();const n=ctx.currentTime;Object.keys(tr).forEach(k=>kill(tr[k],n,.01));playing=false},
    seek(s){if(playing)this.play(s);else off0=s},
    remove(id){if(!tr[id])return;kill(tr[id],ctx.currentTime,.01);tr[id].g.disconnect();delete tr[id]},
    pos,get playing(){return playing},get dur(){return dur},get selected(){return sel},tracks:()=>Object.keys(tr)};
  }
  return{ensure,player,get ctx(){return ctx},get out(){return out},get analyser(){return an},close(){if(ctx)ctx.close()}};
 }
 return{BASE,DRUM_PADS,create,drumKit,renderRiff,renderDrums};
})();
