
window.ModAmostragem=(function(){
 function mount(el){
  el.innerHTML=`<p>O microfone entrega uma onda contínua. Para guardá-la, o computador faz duas coisas: <b>amostra</b> (mede o valor em instantes regulares) e <b>quantiza</b> (arredonda cada medida para um dos níveis possíveis). Mexa nos controles e veja o que se perde.</p>
  <div class="panel"><canvas id="cv" width="900" height="360" role="img" aria-label="Onda senoidal contínua, pontos amostrados e a versão quantizada em degraus"></canvas>
  <div class="ctl"><label for="spp">Amostras por ciclo</label><input id="spp" type="range" min="2" max="32" value="12"><output id="spo">12</output></div>
  <div class="ctl"><label for="bits">Profundidade (bits)</label><input id="bits" type="range" min="1" max="8" value="3"><output id="bo">3</output></div>
  <p id="info"></p></div>
  <p>Poucas amostras por ciclo distorcem a forma da onda (abaixo de 2 por ciclo, o sinal nem é capturado: é o critério de Nyquist). Poucos bits criam degraus grandes, ouvidos como chiado.</p>
  <div class="panel" id="miniq"></div>`;
  const cv=el.querySelector('#cv'),g=cv.getContext('2d'),W=cv.width,H=cv.height;
  const spp=el.querySelector('#spp'),bits=el.querySelector('#bits');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let t=0,raf;
  const y=v=>H/2-v*(H/2-24);
  function draw(){
   const S=+spp.value,B=+bits.value,L=Math.pow(2,B),cycles=3,px=W/cycles;
   el.querySelector('#spo').value=S;el.querySelector('#bo').value=B;
   g.clearRect(0,0,W,H);
   g.strokeStyle='#4a2a31';g.lineWidth=1;
   for(let i=0;i<L;i++){const v=-1+(2*i)/(L-1);g.beginPath();g.moveTo(0,y(v));g.lineTo(W,y(v));g.stroke()}
   const f=x=>Math.sin(2*Math.PI*(x/px)+t);
   const q=v=>Math.round((v+1)/2*(L-1))/(L-1)*2-1;
   g.strokeStyle='#7fb7d9';g.lineWidth=3;g.beginPath();
   for(let x=0;x<=W;x++){x?g.lineTo(x,y(f(x))):g.moveTo(x,y(f(x)))}g.stroke();
   const n=S*cycles,step=W/n;
   g.strokeStyle='#ffb347';g.lineWidth=3;g.beginPath();
   for(let i=0;i<n;i++){const x=i*step,v=q(f(x));
    if(i)g.lineTo(x,g.__py);else g.moveTo(x,y(v));g.lineTo(x,y(v));g.__py=y(v)}
   g.lineTo(W,g.__py);g.stroke();
   g.fillStyle='#c2281f';
   for(let i=0;i<n;i++){const x=i*step;g.beginPath();g.arc(x,y(q(f(x))),5,0,7);g.fill()}
   el.querySelector('#info').textContent=`${n} amostras em 3 ciclos, ${L} níveis possíveis por amostra (${B} bits). Azul: sinal original. Laranja: sinal digital. Pontos vermelhos: valores guardados.`;
   if(!reduce){t-=0.02;raf=requestAnimationFrame(draw)}
  }
  [spp,bits].forEach(i=>i.oninput=()=>{if(reduce)draw()});
  draw();if(window.Quiz&&Quiz.mini)Quiz.mini(el.querySelector('#miniq'),'mic');
  return()=>cancelAnimationFrame(raf);
 }
 return{mount};
})();
