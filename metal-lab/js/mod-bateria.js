
window.ModBateria=(function(){
 const BASE=AudioEngine.BASE,RATES=[44100,22050,11025,8000],BITS=[16,8,4,2];
 const POOL=[[44100,16],[22050,16],[22050,8],[22050,4],[11025,16],[11025,8],[11025,4],[8000,16],[8000,8],[8000,4],[44100,8],[44100,4],[44100,2]];
 const P=AudioProc,esc=s=>MLU.esc(s),tick=()=>new Promise(r=>setTimeout(r,0));
 const pt=(x,d)=>x.toLocaleString('pt-BR',{minimumFractionDigits:d||0,maximumFractionDigits:d==null?3:d});
 const rate=r=>r>=1000?pt(r/1000,3)+' kHz':pt(r)+' Hz',hz=r=>pt(r,1)+' Hz';
 const kb=n=>n<1024?pt(Math.round(n))+' bytes':n<1048576?pt(n/1024,1)+' KB':pt(n/1048576,2)+' MB';
 const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 function mount(el){
  const PADS=AudioEngine.DRUM_PADS;
  const GROOVES={
   metal:{n:'Metal (galope)',bpm:130,g:{kick:[0,2,3,6,8,10,11,14],snare:[4,12],ch:[0,2,4,6,8,10,12,14],oh:[],crash:[0]}},
   rock:{n:'Rock clássico',bpm:110,g:{kick:[0,8,10],snare:[4,12],ch:[0,2,4,6,8,10,12],oh:[14],crash:[0]}},
   double:{n:'Pedal duplo',bpm:145,g:{kick:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15],snare:[4,12],ch:[0,2,4,6,8,10,12,14],oh:[],crash:[0,8]}}
  };
  el.innerHTML=`<p>Aqui você toca uma bateria eletrônica sintetizada no navegador e ouve o que acontece com um som quando a taxa de amostragem e a profundidade de bits diminuem. Tudo é calculado de verdade sobre os números do áudio.</p>
  <div class="panel"><h2>Bateria eletrônica: toque os instrumentos e monte um ritmo</h2>
  <p>Clique nos pads ou use as teclas <code>1</code> a <code>5</code> do teclado. Repare como o bumbo concentra energia nos graves e os pratos/chimbais concentram energia nos agudos — exatamente o que mais sofre quando a taxa de amostragem cai.</p>
  <div class="dpads" role="group" aria-label="Pads da bateria">${PADS.map(p=>`<button class="dpad" data-pad="${p.id}" type="button"><b>${p.name}</b><small>${p.desc}</small><span class="kbd">Tecla ${p.key}</span></button>`).join('')}</div>
  <h3>Sequenciador rítmico (16 passos)</h3>
  <div class="row"><button class="btn" id="dplay">Tocar ritmo</button><button class="btn alt" id="dclr">Limpar</button>
   <label>Ritmo <select id="dpre">${Object.entries(GROOVES).map(([k,v])=>`<option value="${k}">${v.n}</option>`).join('')}</select></label>
   <label>Andamento <input id="dbpm" type="range" min="80" max="180" value="130"><output id="dbpmo">130 BPM</output></label></div>
  <div class="scroll"><div class="seq" id="dseq" role="grid" aria-label="Grade rítmica de 16 passos"></div></div>
  <p class="mobhint hint">Arraste a grade para os lados no celular.</p></div>
  <div class="panel"><h2>Taxa de amostragem e o limite de Nyquist</h2>
  <p>O áudio digital é uma lista de números. Duas escolhas definem a qualidade dele:</p>
  <ul><li><b>Taxa de amostragem:</b> quantas medidas da onda são feitas por segundo. Ela define a maior frequência que o áudio consegue guardar.</li>
  <li><b>Profundidade de bits:</b> em quantos níveis cada medida é arredondada. Ela define o chiado, o ruído de quantização.</li></ul>
  <p><b>Limite de Nyquist.</b> Uma frequência só é registrada corretamente se a taxa for maior que o dobro dela. Por isso a frequência máxima representável é a metade da taxa: <code>f máx = taxa ÷ 2</code>. O que passa desse limite não cabe no áudio. Com um filtro anti-aliasing, é removido. Sem o filtro, volta como uma frequência falsa e mais grave, o aliasing: um som de 6 kHz com taxa de 8 kHz reaparece como 2 kHz.</p>
  <p class="calc2" id="nyq"></p></div>
  <div class="panel" id="srcpanel"><h2>Áudio de trabalho</h2>
  <p id="badge" class="badge prov" role="status"></p>
   <div class="row"><label>Áudio de trabalho <select id="srcsel"><option value="riff">Riff provisório (navegador)</option><option value="drums">Levada de bateria provisória (navegador)</option><option value="sweep">Varredura de frequência provisória (teste de Nyquist)</option><option value="tone">Tom de 1 kHz provisório (teste)</option></select></label></div>

  <p id="srcinfo" class="hint"></p></div>
  <div class="panel"><h2>Laboratório de amostragem</h2>
  <div class="row"><span class="lab">Taxa de amostragem</span><span class="seg" role="group" aria-label="Taxa de amostragem">${RATES.map(r=>`<button class="chip rb" data-r="${r}" aria-pressed="false">${rate(r)}</button>`).join('')}</span></div>
  <div class="row"><span class="lab">Profundidade</span><span class="seg" role="group" aria-label="Profundidade de bits">${BITS.map(b=>`<button class="chip bb" data-b="${b}" aria-pressed="false">${b} bits</button>`).join('')}</span></div>
  <div class="row"><label><input type="checkbox" id="aa" checked> Filtro anti-aliasing</label><label id="blab" hidden>Lado B <select id="bsel"></select></label></div>
  <p id="cfginfo" aria-live="polite"></p>
  <div class="row"><button class="btn" id="play" disabled>Tocar</button><span class="seg" role="group" aria-label="Escolher o lado que você ouve"><button class="chip" id="mA" aria-pressed="false">A: original</button><button class="chip" id="mB" aria-pressed="true">B: reduzido</button></span><button class="btn alt" id="swap">Alternar A/B</button><button class="btn alt" id="dl">Baixar WAV reduzido</button></div>
  <div class="ctl"><label for="pos">Posição</label><input id="pos" type="range" min="0" max="8000" value="0"><output id="ptime">0,0 s</output></div>
  <h3>Forma de onda e pontos de amostragem</h3>
  <canvas id="cw" width="900" height="380" role="img" aria-label="Forma de onda do original em azul, do reconstruído em laranja e as amostras guardadas em vermelho, com o ruído de quantização ampliado abaixo"></canvas>
  <div class="ctl"><label for="win">Janela de tempo</label><input id="win" type="range" min="1" max="20" step="0.5" value="4"><output id="wo"></output></div>
  <div class="ctl"><label for="wpos">Posição da janela</label><input id="wpos" type="range" min="0" max="7000" value="1000"><output id="wpo"></output></div>
  <div class="row"><label><input type="checkbox" id="follow" checked> Seguir a reprodução</label></div>
  <p id="wininfo" class="hint"></p>
  <h3>Espectro de frequências</h3>
  <canvas id="cs" width="900" height="280" role="img" aria-label="Espectro médio do original em azul e do reduzido em laranja, com o limite de Nyquist marcado"></canvas>
  <p class="hint">O espectro mostra quanta energia o som tem em cada frequência. Repare que o laranja desaba na linha de Nyquist: acima dela, não há mais som.</p></div>
  <div class="panel"><h2>Reduzir a taxa não é tocar mais devagar</h2>
  <p>É comum achar que reduzir a taxa é só “tocar mais devagar”. Não é. Na reamostragem, calculam-se novas amostras: o som continua com a mesma duração e o mesmo tom, e só perde o que passa do limite de Nyquist. Se você apenas toca os mesmos números em uma taxa menor, o som sai mais longo e mais grave, e nada de agudo é removido.</p>
  <p id="wmsg" aria-live="polite"></p>
  <div class="row"><button class="btn" id="good">Ouvir a reamostragem correta (lado B)</button><button class="btn alt" id="wrong">Ouvir o erro comum: só mais devagar</button></div></div>
  <div class="panel"><h2>Atividade: qual tem a menor qualidade?</h2>
  <p>Você receberá três versões do mesmo trecho, com configurações diferentes. Ouça cada uma e aponte a de menor qualidade. Depois o módulo revela a configuração e mede a diferença para o original.</p>
  <div class="row"><button class="btn" id="anew" disabled>Nova rodada</button><span id="ascore" role="status"></span></div>
  <div id="around"></div><div id="areveal" role="status"></div></div>`;
  const $=s=>el.querySelector(s),$$=s=>el.querySelectorAll(s);
  const eng=AudioEngine.create();
  let pl=null,pa=null,dead=false,raf=0,dirty=true,drag=false,wrongSrc=null,job=0,job2=0,act=null,mode='B',bsel='nav',score={h:0,t:0};
  const gen={},cfg={R:11025,B:8,aa:true},cache=new Map(),actCache=new Map();
  let src={id:'riff',x:null,name:'',prov:true},view=null,proc=null,specA=null,groupOrig=null,groupVers=[];
  const dur=()=>src.x?src.x.length/BASE:0;
  const setMsg=t=>{$('#srcinfo').textContent=t};
  function ensurePl(){if(!eng.ensure()){setMsg('Este navegador não suporta a Web Audio API, então não há som aqui.');return null}if(!pl)pl=eng.player();return pl}
  function paintBtns(){
   $$('.rb').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.r===cfg.R));$$('.bb').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.b===cfg.B));
   $('#mA').setAttribute('aria-pressed',mode==='A');$('#mB').setAttribute('aria-pressed',mode==='B');
   $('#play').textContent=pl&&pl.playing?'Parar':'Tocar';
  }
  function updateInfo(){
   if(!view||!src.x)return;
   const R=view.R,B=view.B,L=Math.pow(2,B),d=dur(),bps=R*B/8;
   let t='Frequência máxima representável (Nyquist): '+hz(R/2)+'. Taxa de dados: '+kb(bps)+'/s. Este trecho de '+pt(d,1)+' s ocuparia '+kb(bps*d)+' (o original em 16 bits ocupa '+kb(BASE*2*d)+'). Níveis por amostra: '+pt(L)+'.';
   if(view.kind==='nav')t+=' Medido neste áudio: relação sinal-ruído em relação ao original de '+pt(proc.snr,1)+' dB (quanto maior, mais fiel); ruído de quantização de '+pt(proc.snrQ,1)+' dB; valores distintos nas amostras guardadas: '+pt(proc.distinct)+'.';
   else t+=' Arquivo carregado: '+view.name+', com '+pt(view.distinct)+' valores distintos nas amostras.';
   $('#cfginfo').textContent=t;
   $('#nyq').innerHTML='Com a taxa de <b>'+hz(R)+'</b>, a frequência máxima representável é <b>'+hz(R/2)+'</b>. '+(R>=BASE?'Todo o som audível cabe.':(view.kind==='nav'&&!cfg.aa?'Sem o filtro, o que passa disso volta como frequências falsas (aliasing).':'O que passa disso é removido do sinal.'));
   const w=$('#wmsg'),R2=cfg.R;
   w.textContent=R2>=BASE?'Escolha uma taxa menor para comparar.':'Tocar os mesmos números a '+hz(R2)+' em vez de '+hz(BASE)+' é tocar a '+pt(R2/BASE,3)+'× da velocidade: a duração de '+pt(d,1)+' s viraria '+pt(d*BASE/R2,1)+' s e uma nota de 1.000 Hz passaria a '+pt(1000*R2/BASE,0)+' Hz. Na reamostragem, a duração continua '+pt(d,1)+' s e a nota continua em 1.000 Hz.';
   $('#wrong').disabled=R2>=BASE;
  }
  function drawWave(pos){
   if(!view)return;const cv=$('#cw'),g=cv.getContext('2d'),W=cv.width,H=cv.height,D=+$('#win').value/1000,x=src.x,total=x.length/BASE;
   let t0=+$('#wpos').value/1000;
   if(pos!=null&&$('#follow').checked){t0=Math.max(0,Math.min(pos-D/2,total-D));$('#wpos').value=Math.round(t0*1000);$('#wpo').value=pt(t0*1000,0)+' ms'}
   const topH=H*0.62,mid=topH/2+10,amp=topH/2-12,eTop=H*0.70,eH=H*0.24,eMid=eTop+eH/2,X=t=>(t-t0)/D*W;
   g.clearRect(0,0,W,H);g.font='bold 14px sans-serif';
   const L=Math.pow(2,view.B);g.lineWidth=1;g.strokeStyle='#3a2025';g.fillStyle='#8f8080';
   if(L<=32){for(let i=0;i<L;i++){const y=mid-(i/(L-1)*2-1)*amp;g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}g.fillText(L+' níveis possíveis (linhas horizontais)',W-300,mid+amp+18)}
   else{g.beginPath();g.moveTo(0,mid);g.lineTo(W,mid);g.stroke()}
   const line=(arr,col,wd,i0,i1,rt)=>{g.strokeStyle=col;g.lineWidth=wd;g.beginPath();for(let i=i0;i<=i1;i++){const px=X(i/rt),py=mid-arr[i]*amp;i===i0?g.moveTo(px,py):g.lineTo(px,py)}g.stroke()};
   line(x,'#7fb7d9',2,Math.max(0,Math.floor(t0*BASE)),Math.min(x.length-1,Math.ceil((t0+D)*BASE)),BASE);
   line(view.recon,'#ffb347',2,Math.max(0,Math.floor(t0*BASE)),Math.min(x.length-1,Math.ceil((t0+D)*BASE)),BASE);
   const R=view.R,n0=Math.max(0,Math.ceil(t0*R)),n1=Math.min(view.low.length-1,Math.floor((t0+D)*R)),np=Math.max(0,n1-n0+1);
   g.fillStyle='#c2281f';g.strokeStyle='#c2281f';g.lineWidth=1;
   for(let n=n0;n<=n1;n++){const px=X(n/R),py=mid-view.low[n]*amp;if(np<=120){g.beginPath();g.moveTo(px,mid);g.lineTo(px,py);g.stroke()}g.beginPath();g.arc(px,py,np>150?2.5:4,0,6.3);g.fill()}
   let me=1e-12;const ev=i=>view.kind==='nav'?view.err[i]:0;
   if(view.kind==='nav'){for(let n=n0;n<=n1;n++)me=Math.max(me,Math.abs(view.err[n]))}
   else{for(let i=Math.floor(t0*BASE);i<=Math.min(x.length-1,Math.ceil((t0+D)*BASE));i++)me=Math.max(me,Math.abs(view.recon[i]-x[i]))}
   const sc=(eH/2*0.9)/me;g.strokeStyle='#9bd49b';g.fillStyle='#9bd49b';g.lineWidth=1.5;
   g.beginPath();g.moveTo(0,eMid);g.lineTo(W,eMid);g.strokeStyle='#3a2025';g.stroke();g.strokeStyle='#9bd49b';
   if(view.kind==='nav'){for(let n=n0;n<=n1;n++){const px=X(n/R);g.beginPath();g.moveTo(px,eMid);g.lineTo(px,eMid-view.err[n]*sc);g.stroke()}}
   else{g.beginPath();for(let i=Math.floor(t0*BASE);i<=Math.min(x.length-1,Math.ceil((t0+D)*BASE));i++){const px=X(i/BASE),py=eMid-(view.recon[i]-x[i])*sc;i===Math.floor(t0*BASE)?g.moveTo(px,py):g.lineTo(px,py)}g.stroke()}
   g.fillText((view.kind==='nav'?'Ruído de quantização (erro de cada amostra)':'Diferença entre B e A')+', ampliado '+pt(sc/amp,0)+'×',8,eTop-2);
   g.fillStyle='#7fb7d9';g.fillText('Original (azul)',8,16);g.fillStyle='#ffb347';g.fillText('Reconstruído (laranja)',130,16);g.fillStyle='#c2281f';g.fillText('Amostras guardadas (vermelho)',290,16);
   g.fillStyle='#8f8080';g.fillText(pt(t0*1000,1)+' ms',6,H-4);const tr=pt((t0+D)*1000,1)+' ms';g.fillText(tr,W-g.measureText(tr).width-6,H-4);
   $('#wo').value=pt(D*1000,1)+' ms';$('#wpo').value=pt(t0*1000,0)+' ms';
   $('#wininfo').textContent='Nesta janela de '+pt(D*1000,1)+' ms há '+pt(Math.min(x.length-1,Math.ceil((t0+D)*BASE))-Math.max(0,Math.floor(t0*BASE))+1)+' amostras do original ('+pt(BASE)+' Hz) e '+pt(np)+' amostras guardadas a '+pt(R)+' Hz (esperado cerca de '+pt(R*D,1)+').';
  }
  function drawSpec(){
   if(!view||!specA)return;const cv=$('#cs'),g=cv.getContext('2d'),W=cv.width,H=cv.height,pl0=46,pb=26,pt0=10,w=W-pl0-6,h=H-pb-pt0;
   const ref=Math.max(...specA.p),db=p=>Math.max(-100,10*Math.log10(p/ref+1e-30)),fx=f=>pl0+f/(BASE/2)*w,fy=d=>pt0+(-d/100)*h;
   g.clearRect(0,0,W,H);g.font='13px sans-serif';g.lineWidth=1;g.strokeStyle='#3a2025';g.fillStyle='#8f8080';
   for(let d=0;d>=-100;d-=20){g.beginPath();g.moveTo(pl0,fy(d));g.lineTo(W-6,fy(d));g.stroke();g.fillText(d+' dB',4,fy(d)+4)}
   for(let f=0;f<=22000;f+=2000){g.fillText((f/1000)+'k',fx(f)-8,H-8)}
   const curve=(sp,col)=>{g.strokeStyle=col;g.lineWidth=2;g.beginPath();for(let k=0;k<=sp.N/2;k++){const px=fx(k*sp.binHz),py=fy(db(sp.p[k]));k===0?g.moveTo(px,py):g.lineTo(px,py)}g.stroke()};
   curve(specA,'#7fb7d9');curve(view.spec,'#ffb347');
   const nx=fx(view.R/2);if(view.R<BASE){g.setLineDash([6,4]);g.strokeStyle='#efe6d8';g.beginPath();g.moveTo(nx,pt0);g.lineTo(nx,H-pb);g.stroke();g.setLineDash([]);g.fillStyle='#efe6d8';g.fillText('Nyquist: '+rate(view.R/2),Math.min(nx+6,W-130),pt0+14)}
   g.fillStyle='#7fb7d9';g.fillText('original',pl0+6,H-pb-6);g.fillStyle='#ffb347';g.fillText('reduzido',pl0+70,H-pb-6);
  }
  async function refresh(){
   if(!src.x)return;const my=++job2;$('#cfginfo').textContent='Calculando...';await tick();
   if(bsel==='nav'){
    const key=cfg.R+'|'+cfg.B+'|'+cfg.aa;let p=cache.get(key);
    if(!p){p=P.process(src.x,BASE,cfg.R,cfg.B,cfg.aa);p.snr=P.snr(src.x,p.recon);p.snrQ=P.snr(p.lowPre,p.low);p.distinct=P.distinct(p.low);p.spec=P.spectrum(p.recon,BASE,2048);cache.set(key,p)}
    if(my!==job2)return;proc=p;view={kind:'nav',low:p.low,lowPre:p.lowPre,R:p.R,B:p.B,recon:p.recon,err:p.err,spec:p.spec};
   }else{const gv=groupVers[+bsel];if(!gv)return;if(!gv.spec)gv.spec=P.spectrum(gv.recon,BASE,2048);view={kind:'grp',low:gv.low,R:gv.rate,B:gv.bits,recon:gv.recon,spec:gv.spec,name:gv.name,distinct:gv.distinct}}
   if(!specA)specA=P.spectrum(src.x,BASE,2048);
   if(pl&&pl.playing)pl.set('B',view.recon);
   $('#dl').hidden=view.kind!=='nav';$$('.rb,.bb,#aa').forEach(c=>c.disabled=view.kind!=='nav');
   updateInfo();dirty=true;paintBtns();
  }
  async function useSource(id){
   const my=++job;stopAll();$('#play').disabled=true;$('#anew').disabled=true;setMsg('Preparando o áudio...');await tick();
   let x,name,prov=true;
   if(id==='group'&&groupOrig){const k=$('#norm').checked?0.9/Math.max(1e-9,groupOrig.peak):1;x=Float32Array.from(groupOrig.x,v=>v*k);name=groupOrig.name;prov=false}
   else if(id==='drums'){if(!gen.drums)gen.drums=await AudioEngine.renderDrums();x=gen.drums;name='Levada de bateria provisória de 8 s'}
   else if(id==='sweep'){x=gen.sweep||(gen.sweep=P.sweep(BASE,6,100,20000,0.8));name='Varredura de frequência provisória (100 Hz a 20 kHz)'}
   else if(id==='tone'){x=gen.tone||(gen.tone=P.tone(BASE,4,1000,0.8));name='Tom de 1 kHz provisório'}
   else{id='riff';if(!gen.riff)gen.riff=await AudioEngine.renderRiff();x=gen.riff;name='Riff provisório de 8 s'}
   if(my!==job||dead)return;
   src={id,x,name,prov};cache.clear();actCache.clear();specA=null;act=null;$('#around').textContent='';$('#areveal').textContent='';
   $('#srcsel').value=id;
   const b=$('#badge');b.className='badge '+(prov?'prov':'grp');
   b.innerHTML=prov?'<strong>ÁUDIO DEMO</strong>: '+esc(name)+', gerado pelo navegador. Gerado localmente via Web Audio.':'<strong>ARQUIVO CARREGADO</strong>: '+esc(name);
   let pk=0;for(let i=0;i<x.length;i++)pk=Math.max(pk,Math.abs(x[i]));
   setMsg(name+': '+pt(x.length/BASE,1)+' s, '+pt(BASE)+' Hz, pico '+pt(pk,2)+'.');
   const ms=Math.floor(x.length/BASE*1000);$('#pos').max=ms;$('#pos').value=0;$('#ptime').value='0,0 s';
   $('#wpos').max=Math.max(1,ms-20);$('#wpos').value=Math.min(1000,Math.floor(ms/3));
   await refresh();$('#play').disabled=false;$('#anew').disabled=false;
  }
  /* ----- reprodução ----- */
  function stopAct(){if(pa&&pa.playing)pa.stop();$$('.av').forEach(b=>{b.setAttribute('aria-pressed','false');b.textContent='Ouvir'})}
  function stopWrong(){if(wrongSrc){try{wrongSrc.onended=null;wrongSrc.stop()}catch(e){}wrongSrc=null}$('#wrong').textContent='Ouvir o erro comum: só mais devagar'}
  function stopMain(){if(pl&&pl.playing)pl.stop();paintBtns()}
  function stopAll(){stopMain();stopAct();stopWrong();stopDrums()}
  function play(){
   if(!view)return;const Pl=ensurePl();if(!Pl)return;stopAct();stopWrong();stopDrums();
   Pl.set('A',src.x);Pl.set('B',view.recon);Pl.select(mode);Pl.play(+$('#pos').value/1000);paintBtns();
  }
  $('#play').onclick=()=>{if(pl&&pl.playing)stopMain();else play()};
  const setMode=m=>{mode=m;if(pl)pl.select(m);paintBtns()};
  $('#mA').onclick=()=>setMode('A');$('#mB').onclick=()=>setMode('B');$('#swap').onclick=()=>setMode(mode==='A'?'B':'A');
  $('#pos').onpointerdown=()=>{drag=true};window.addEventListener('pointerup',()=>{drag=false});
  $('#pos').oninput=()=>{const v=+$('#pos').value/1000;$('#ptime').value=pt(v,1)+' s';if(pl)pl.seek(v)};
  $$('.rb').forEach(b=>b.onclick=()=>{cfg.R=+b.dataset.r;paintBtns();refresh()});
  $$('.bb').forEach(b=>b.onclick=()=>{cfg.B=+b.dataset.b;paintBtns();refresh()});
  $('#aa').onchange=()=>{cfg.aa=$('#aa').checked;refresh()};
  $('#bsel').onchange=()=>{bsel=$('#bsel').value;refresh()};
   $('#srcsel').onchange=()=>useSource($('#srcsel').value);

  ['#win','#wpos'].forEach(s=>$(s).oninput=()=>{if(s==='#wpos')$('#follow').checked=false;dirty=true;if(!(pl&&pl.playing))drawWave(null)});
  $('#follow').onchange=()=>{dirty=true};
  $('#dl').onclick=()=>{if(!view||view.kind!=='nav')return;
   const by=P.encodeWav(view.low,view.R,view.B<=8?8:16),a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob([by],{type:'audio/wav'}));a.download=(src.prov?'provisorio-':'')+'bateria-'+view.R+'Hz-'+view.B+'bit.wav';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
  $('#good').onclick=()=>{stopWrong();if(cfg.R>=BASE){$('#wmsg').textContent='Escolha uma taxa menor que 44,1 kHz para ouvir a diferença.';return}mode='B';if(pl&&pl.playing){pl.select('B');paintBtns()}else play()};
  $('#wrong').onclick=()=>{
   if(wrongSrc){stopWrong();return}if(!view||cfg.R>=BASE||!ensurePl())return;stopMain();stopAct();
   const c=eng.ctx,b=c.createBuffer(1,src.x.length,BASE);b.copyToChannel(src.x,0);const s=c.createBufferSource();s.buffer=b;s.playbackRate.value=cfg.R/BASE;s.connect(eng.out);s.start();
   s.onended=()=>{if(wrongSrc===s){wrongSrc=null;$('#wrong').textContent='Ouvir o erro comum: só mais devagar'}};wrongSrc=s;$('#wrong').textContent='Parar o erro comum';
  };
  function actInfo(i){
   if(actCache.has(i))return actCache.get(i);
   const [R,B]=POOL[i],x=src.x,p=P.process(x,BASE,R,B,true),pre=R===BASE?p.lowPre:P.fit(P.resample(p.lowPre,R,BASE,{cutoff:0.5}),x.length);
   let eb=0,eq=0;for(let k=0;k<x.length;k++){const a=x[k]-pre[k],b=pre[k]-p.recon[k];eb+=a*a;eq+=b*b}
   const it={R,B,recon:p.recon,snr:P.snr(x,p.recon),snrQ:P.snr(p.lowPre,p.low),eb,eq,distinct:P.distinct(p.low)};actCache.set(i,it);return it;
  }
  function explain(it){
   const L=Math.pow(2,it.B);let c=it.R>=BASE?'q':(it.eb>2*it.eq?'b':(it.eq>2*it.eb?'q':'ambos'));
   const rt=it.R>=BASE?'A taxa de '+hz(BASE)+' guarda até '+hz(BASE/2)+', então nada audível foi perdido pela taxa.':'Com '+hz(it.R)+', o limite de Nyquist é '+hz(it.R/2)+': tudo acima disso foi removido, e o som fica abafado.';
   const bt='Com '+it.B+' bits há '+pt(L)+' níveis por amostra: o arredondamento cria o ruído de quantização, que soa como chiado (medido '+pt(it.snrQ,1)+' dB).';
   const head=c==='b'?'O principal motivo foi a taxa de amostragem. ':c==='q'?'O principal motivo foi a profundidade de bits. ':'Os dois fatores pesaram. ';
   return head+rt+' '+bt;
  }
  async function newRound(){
   if(!src.x)return;stopAll();$('#anew').disabled=true;$('#areveal').innerHTML='';$('#around').textContent='Preparando as três versões...';await tick();
   let picks=null;
   for(let t=0;t<60&&!picks;t++){
    const idx=shuffle(POOL.map((_,i)=>i)).slice(0,3),its=idx.map(actInfo).map((it,k)=>({...it,i:idx[k]})).sort((a,b)=>a.snr-b.snr);
    if(its[1].snr-its[0].snr>=3)picks=shuffle(its);
   }
   if(!picks){picks=shuffle(POOL.map((_,i)=>actInfo(i)).sort((a,b)=>a.snr-b.snr).slice(0,3))}
   const worst=picks.reduce((m,it,k)=>it.snr<picks[m].snr?k:m,0);
   act={items:picks,worst,done:false};pa=eng.player();
   $('#around').innerHTML=picks.map((it,k)=>`<div class="acard"><b>Versão ${'ABC'[k]}</b><button class="btn alt av" data-k="${k}" aria-pressed="false">Ouvir</button><button class="btn pk" data-k="${k}">Esta tem a menor qualidade</button></div>`).join('')+'<p class="hint">Trocar de versão mantém o ponto do trecho, para você comparar o mesmo instante.</p>';
   $$('.av').forEach(b=>b.onclick=()=>listen(+b.dataset.k));$$('.pk').forEach(b=>b.onclick=()=>pick(+b.dataset.k));
   $('#anew').disabled=false;
  }
  function listen(k){
   if(!eng.ensure()||!act)return;stopMain();stopWrong();
   if(!pa.tracks().length)act.items.forEach((it,i)=>pa.set('v'+i,it.recon));
   if(pa.playing&&pa.selected==='v'+k){pa.stop()}else{pa.select('v'+k);if(!pa.playing)pa.play(0)}
   $$('.av').forEach(b=>{const on=pa.playing&&pa.selected==='v'+b.dataset.k;b.setAttribute('aria-pressed',on);b.textContent=on?'Parar':'Ouvir'});
  }
  function pick(k){
   if(!act||act.done)return;act.done=true;stopAct();score.t++;const ok=k===act.worst;if(ok)score.h++;
   $$('.pk').forEach(b=>b.disabled=true);$('#ascore').textContent='Placar: '+score.h+' de '+score.t;
   const rows=act.items.map((it,i)=>`<tr${i===act.worst?' class="worstrow"':''}><td>Versão ${'ABC'[i]}</td><td>${rate(it.R)}</td><td>${it.B} bits</td><td>${hz(it.R/2)}</td><td>${pt(Math.pow(2,it.B))}</td><td>${pt(it.snr,1)} dB</td></tr>`).join('');
   $('#areveal').innerHTML=`<p><b>${ok?'Acertou!':'Errou.'}</b> A de menor qualidade era a <b>versão ${'ABC'[act.worst]}</b>.</p><div class="scroll"><table class="cmpt"><tr><th></th><th>Taxa</th><th>Bits</th><th>Frequência máxima</th><th>Níveis</th><th>Fidelidade ao original</th></tr>${rows}</table></div><p class="hint">Fidelidade = relação sinal-ruído entre a versão e o original (quanto maior, mais parecida).</p>`+act.items.map((it,i)=>`<p><b>Versão ${'ABC'[i]}</b> (${rate(it.R)}, ${it.B} bits): ${esc(explain(it))}</p>`).join('');
  }
  $('#anew').onclick=newRound;
  let kit=null,dTimer=0,dStep=0,dPlay=false;
  const dGrid=Object.fromEntries(PADS.map(p=>[p.id,Array(16).fill(false)]));
  function triggerPad(id){
   if(!eng.ensure())return;
   if(!kit)kit=AudioEngine.drumKit(eng.ctx,eng.out);
   kit(id,eng.ctx.currentTime,0.95);
   const btn=el.querySelector(`.dpad[data-pad="${id}"]`);
   if(btn){btn.classList.add('hit');setTimeout(()=>btn.classList.remove('hit'),110)}
  }
  function renderDSeq(){
   const g=$('#dseq');let h='<span></span>';
   for(let c=0;c<16;c++)h+=`<span class="sn${c%4===0?' b':''}">${c+1}</span>`;
   PADS.forEach(p=>{
    h+=`<span class="rl">${p.name.split(' ')[0]}</span>`;
    for(let c=0;c<16;c++)h+=`<button class="cell${c%4===0?' b':''}" data-p="${p.id}" data-c="${c}" aria-pressed="${dGrid[p.id][c]}" aria-label="${p.name}, passo ${c+1}"></button>`;
   });
   g.innerHTML=h;
   g.querySelectorAll('.cell').forEach(b=>b.onclick=()=>{const id=b.dataset.p,c=+b.dataset.c;dGrid[id][c]=!dGrid[id][c];b.setAttribute('aria-pressed',dGrid[id][c])});
  }
  function loadGroove(k){
   const gr=GROOVES[k];if(!gr)return;
   PADS.forEach(p=>dGrid[p.id].fill(false));
   Object.entries(gr.g).forEach(([id,cols])=>cols.forEach(c=>{if(dGrid[id])dGrid[id][c]=true}));
   $('#dbpm').value=gr.bpm;$('#dbpmo').value=gr.bpm+' BPM';
   renderDSeq();
  }
  function stopDrums(){
   if(dTimer){clearInterval(dTimer);dTimer=0}
   dPlay=false;$('#dplay').textContent='Tocar ritmo';
   $$('#dseq .cell.head').forEach(c=>c.classList.remove('head'));
  }
  function startDrums(){
   if(!eng.ensure())return;stopMain();stopAct();stopWrong();
   if(!kit)kit=AudioEngine.drumKit(eng.ctx,eng.out);
   dPlay=true;dStep=0;$('#dplay').textContent='Parar ritmo';
   const tickStep=()=>{
    if(!dPlay||dead)return;
    $$('#dseq .cell.head').forEach(c=>c.classList.remove('head'));
    PADS.forEach(p=>{
     const cell=el.querySelector(`#dseq .cell[data-p="${p.id}"][data-c="${dStep}"]`);
     if(cell)cell.classList.add('head');
     if(dGrid[p.id][dStep])kit(p.id,eng.ctx.currentTime,0.9);
    });
    dStep=(dStep+1)%16;
   };
   tickStep();
   dTimer=setInterval(tickStep,60000/(+$('#dbpm').value*4));
  }
  $$('.dpad').forEach(b=>b.onclick=()=>triggerPad(b.dataset.pad));
  $('#dplay').onclick=()=>dPlay?stopDrums():startDrums();
  $('#dclr').onclick=()=>{PADS.forEach(p=>dGrid[p.id].fill(false));renderDSeq()};
  $('#dpre').onchange=()=>loadGroove($('#dpre').value);
  $('#dbpm').oninput=()=>{const v=+$('#dbpm').value;$('#dbpmo').value=v+' BPM';if(dPlay){stopDrums();startDrums()}};
  const onKey=e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT'||e.target.tagName==='TEXTAREA')return;
   const p=PADS.find(x=>x.key===e.key);if(p){e.preventDefault();triggerPad(p.id)}};
  window.addEventListener('keydown',onKey);
  loadGroove('metal');
  function frame(){
   raf=requestAnimationFrame(frame);if(dead||!view)return;
   if(pl&&pl.playing){const p=pl.pos();if(!drag){$('#pos').value=Math.round(p*1000);$('#ptime').value=pt(p,1)+' s'}drawWave(p);if(dirty){drawSpec();dirty=false}}
   else if(dirty){drawWave(null);drawSpec();dirty=false}
  }
  paintBtns();frame();useSource('riff');
  ModBateria._state={get src(){return src},get view(){return view},get proc(){return proc},get cfg(){return cfg},get pl(){return pl},get act(){return act},get groupOrig(){return groupOrig},get groupVers(){return groupVers},get mode(){return mode},eng};
  return()=>{dead=true;cancelAnimationFrame(raf);window.removeEventListener('keydown',onKey);stopAll();eng.close();ModBateria._state=null};
 }
 return{mount,_state:null};
})();
