window.ModOnda=(function(){
 function mount(el){
  el.innerHTML=`<p>Som é vibração do ar. Uma onda tem <b>frequência</b> (ciclos por segundo, define se a nota é grave ou aguda) e <b>amplitude</b> (altura da onda, define o volume). O <b>período</b> é o tempo de um ciclo: T = 1 / f.</p>
  <div class="panel"><canvas id="cv" width="900" height="320" role="img" aria-label="Osciloscópio com a forma de onda do som que está tocando"></canvas>
  <div class="row"><button class="btn" id="play" aria-pressed="false">Tocar</button>
   <label>Forma de onda <select id="shape"><option value="sine">Senoidal</option><option value="triangle">Triangular</option><option value="sawtooth">Dente de serra</option><option value="square">Quadrada</option></select></label>
   <label><input type="checkbox" id="dist"> Distorção do amplificador</label></div>
  <div class="ctl"><label for="freq">Frequência</label><input id="freq" type="range" min="55" max="1000" value="110"><output id="fo"></output></div>
  <div class="ctl"><label for="amp">Amplitude</label><input id="amp" type="range" min="0" max="100" value="30"><output id="ao"></output></div>
  <div class="row"><span>Notas de guitarra:</span><button class="btn alt" data-f="82.4">Mi grave (82 Hz)</button><button class="btn alt" data-f="110">Lá (110 Hz)</button><button class="btn alt" data-f="329.6">Mi agudo (330 Hz)</button></div>
  <p id="info"></p><p id="warn" role="status"></p></div>
  <div class="panel"><h2>Experimente</h2><ul>
   <li>Aumente a frequência e ouça a nota ficar mais aguda. A onda no osciloscópio fica mais apertada.</li>
   <li>Aumente a amplitude: o som fica mais forte e a onda mais alta, mas a frequência continua a mesma.</li>
   <li>Troque a forma de onda: a nota é a mesma, mas o timbre muda, porque cada forma tem harmônicos diferentes.</li>
   <li>Ligue a distorção: o amplificador corta os picos da onda (clipping) e a senoide vira quase uma quadrada. É o som característico do metal.</li></ul>
   <p>Comece com o volume do computador baixo. Os sons são gerados na hora pelo navegador.</p></div>
  <div class="panel" id="miniq"></div>`;
  const $=s=>el.querySelector(s);
  const cv=$('#cv'),g=cv.getContext('2d'),W=cv.width,H=cv.height;
  const AC=window.AudioContext||window.webkitAudioContext;
  let ctx,osc,gain,shaper,an,playing=false,raf;
  const MAXG=0.5;
  const curve=(()=>{const n=1024,c=new Float32Array(n);for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=0.5*Math.tanh(10*x)}return c})();
  const f=()=>+$('#freq').value,a=()=>+$('#amp').value/100*MAXG;
  function labels(){
   $('#fo').value=Math.round(f())+' Hz';$('#ao').value=Math.round(a()/MAXG*100)+'%';
   $('#info').textContent=`Período: ${(1000/f()).toFixed(2)} ms por ciclo (T = 1 / ${Math.round(f())} Hz). Amplitude: ${Math.round(a()/MAXG*100)}% do máximo.`;
  }
  function build(){
   ctx=new AC();an=ctx.createAnalyser();an.fftSize=4096;
   gain=ctx.createGain();gain.gain.value=0;
   shaper=ctx.createWaveShaper();
   gain.connect(shaper);shaper.connect(an);an.connect(ctx.destination);
  }
  function start(){
   if(!AC){$('#warn').textContent='Este navegador não suporta Web Audio API.';return}
   if(!ctx)build();
   ctx.resume();
   osc=ctx.createOscillator();osc.type=$('#shape').value;osc.frequency.value=f();
   osc.connect(gain);osc.start();
   gain.gain.setTargetAtTime(a(),ctx.currentTime,0.02);
   shaper.curve=$('#dist').checked?curve:null;
   playing=true;$('#play').textContent='Parar';$('#play').setAttribute('aria-pressed','true');
  }
  function stop(){
   if(!playing)return;
   gain.gain.setTargetAtTime(0,ctx.currentTime,0.02);
   const o=osc;setTimeout(()=>{try{o.stop();o.disconnect()}catch(e){}},120);
   playing=false;$('#play').textContent='Tocar';$('#play').setAttribute('aria-pressed','false');
  }
  $('#play').onclick=()=>playing?stop():start();
  $('#freq').oninput=()=>{labels();if(playing)osc.frequency.setTargetAtTime(f(),ctx.currentTime,0.01)};
  $('#amp').oninput=()=>{labels();if(playing)gain.gain.setTargetAtTime(a(),ctx.currentTime,0.02)};
  $('#shape').onchange=()=>{if(playing)osc.type=$('#shape').value};
  $('#dist').onchange=()=>{if(shaper)shaper.curve=$('#dist').checked?curve:null;$('#warn').textContent=$('#dist').checked?'Distorção ligada: o som fica mais intenso. Cuidado com o volume.':''};
  el.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{$('#freq').value=b.dataset.f;$('#freq').oninput()});
  const Y=v=>H/2-(v/MAXG)*(H/2-24);
  function theory(){
   const sh=$('#shape').value,cyc=3;g.strokeStyle='#7fb7d9';g.lineWidth=3;g.beginPath();
   for(let x=0;x<=W;x++){const p=(x/W*cyc)%1;let v=sh==='sine'?Math.sin(2*Math.PI*p):sh==='square'?(p<.5?1:-1):sh==='sawtooth'?2*p-1:(p<.5?4*p-1:3-4*p);
    v*=a();if($('#dist').checked)v=0.5*Math.tanh(10*v);x?g.lineTo(x,Y(v)):g.moveTo(x,Y(v))}g.stroke();
  }
  function scope(){
   const buf=new Float32Array(an.fftSize);an.getFloatTimeDomainData(buf);
   const per=Math.round(ctx.sampleRate/f()),show=per*3;let s=0;
   for(let i=1;i<buf.length-show;i++){if(buf[i-1]<0&&buf[i]>=0){s=i;break}}
   g.strokeStyle='#ffb347';g.lineWidth=3;g.beginPath();
   for(let x=0;x<=W;x++){const v=buf[s+Math.floor(x/W*show)]||0;x?g.lineTo(x,Y(v)):g.moveTo(x,Y(v))}g.stroke();
  }
  function frame(){
   g.clearRect(0,0,W,H);g.strokeStyle='#4a2a31';g.lineWidth=1;
   g.beginPath();g.moveTo(0,H/2);g.lineTo(W,H/2);g.stroke();
   playing?scope():theory();
   raf=requestAnimationFrame(frame);
  }
  labels();frame();if(window.Quiz&&Quiz.mini)Quiz.mini($('#miniq'),'amp');
  return()=>{cancelAnimationFrame(raf);try{if(osc)osc.stop()}catch(e){}if(ctx)ctx.close()};
 }
 return{mount};
})();
