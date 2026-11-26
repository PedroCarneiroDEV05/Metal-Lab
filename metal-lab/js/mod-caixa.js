window.ModCaixa=(function(){
 const BASE=AudioEngine.BASE,P=AudioProc,esc=s=>MLU.esc(s),tick=()=>new Promise(r=>setTimeout(r,0));
 const pt=(x,d)=>x.toLocaleString('pt-BR',{minimumFractionDigits:d||0,maximumFractionDigits:d==null?2:d});
 const kb=n=>n<1024?pt(Math.round(n),0)+' bytes':n<1048576?pt(n/1024,1)+' KB':pt(n/1048576,2)+' MB';
 const PROFILES={
  128:{label:'128 kbps (simulação)',cutoff:16000,bits:12,desc:'Corta agudos acima de ~16 kHz. Boa qualidade para uso geral.'},
  64:{label:'64 kbps (simulação)',cutoff:11000,bits:9,desc:'Corta acima de ~11 kHz e reduz precisão. Já se nota perda de brilho nos pratos.'},
  32:{label:'32 kbps (simulação)',cutoff:6500,bits:6,desc:'Corta acima de ~6,5 kHz com artefatos audíveis. Som abafado e metálico.'}
 };
 const CASES=[
  {q:'Você gravou a faixa principal da banda no estúdio e quer guardar a matriz original para editar e mixar no futuro sem nenhuma perda.',ans:'WAV',opts:['WAV','MP3 128 kbps','MP3 32 kbps','MIDI'],why:'WAV guarda o áudio PCM sem compressão e sem perdas, ideal para edição e matriz de estúdio.'},
  {q:'Você quer arquivar sua coleção de álbuns com qualidade idêntica à do CD, mas economizando cerca de 40% a 50% de espaço no disco.',ans:'FLAC',opts:['WAV','FLAC','MP3 128 kbps','MIDI'],why:'FLAC usa compressão sem perdas: reduz o tamanho pela metade e reconstrói os bits idênticos ao original.'},
  {q:'Você precisa enviar um trecho de áudio rápido pelo celular em conexão lenta, priorizando o menor arquivo possível mesmo perdendo agudos.',ans:'MP3 64 kbps',opts:['WAV','FLAC','MP3 128 kbps','MP3 64 kbps'],why:'MP3 a 64 kbps gera um arquivo muito pequeno (cerca de 8 KB/s), aceitável para prévia rápida com perda de qualidade.'},
  {q:'Você quer publicar um podcast ou demonstração musical na web com bom equilíbrio entre qualidade audível e tamanho leve.',ans:'MP3 128 kbps',opts:['WAV','FLAC','MP3 128 kbps','MIDI'],why:'128 kbps (ou AAC/OGG equivalente) reduz ~11× o tamanho do WAV mantendo boa clareza para a maioria dos ouvintes.'},
  {q:'Você quer salvar uma composição de teclado e bateria para poder trocar os instrumentos e mudar o andamento depois, ocupando poucos kilobytes.',ans:'MIDI',opts:['WAV','FLAC','MP3 128 kbps','MIDI'],why:'MIDI não guarda áudio, mas instruções musicais (notas, duração, instrumento), permitindo edição total em poucos bytes.'}
 ];
 function losslessRoundTrip(x){
  const n=x.length,pcm=new Int16Array(n);
  for(let i=0;i<n;i++)pcm[i]=Math.max(-32768,Math.min(32767,Math.round(x[i]*32767)));
  const out=[];let prev=0;
  for(let i=0;i<n;i++){
   const d=pcm[i]-prev;prev=pcm[i];
   let z=d>=0?d*2:(-d)*2-1;
   while(z>=128){out.push((z&127)|128);z>>>=7}
   out.push(z);
  }
  const comp=new Uint8Array(out),dec=new Int16Array(n);
  let pos=0,cur=0;
  for(let i=0;i<n;i++){
   let z=0,sh=0,b;
   do{b=comp[pos++];z|=(b&127)<<sh;sh+=7}while(b&128);
   const d=(z&1)?-((z+1)>>>1):(z>>>1);
   cur+=d;dec[i]=cur;
  }
  let maxErr=0;
  for(let i=0;i<n;i++)maxErr=Math.max(maxErr,Math.abs(pcm[i]-dec[i]));
  return{rawBytes:n*2,compBytes:comp.length,ratio:comp.length/(n*2),maxErr,samples:n};
 }
 function mount(el){
  el.innerHTML=`<p>Aqui você entende a diferença entre formatos de áudio sem compressão, com compressão sem perdas e com perdas, compara tamanhos reais e testa como o bitrate afeta o som.</p>
  <div class="panel"><h2>Formatos de áudio e compressão</h2>
  <p>Um arquivo de áudio digital pode guardar as amostras brutas ou comprimi-las para ocupar menos espaço:</p>
  <ul><li><b>Sem compressão (WAV / PCM):</b> guarda todas as amostras intactas. Qualidade máxima, arquivo grande (~10 MB por minuto em estéreo 44,1 kHz / 16 bits).</li>
  <li><b>Compressão sem perdas (FLAC / ALAC):</b> aproveita padrões do sinal para reduzir o tamanho (geralmente 40% a 60% do WAV) e <b>reconstrói o áudio 100% idêntico</b> ao original na reprodução.</li>
  <li><b>Compressão com perdas (MP3 / AAC / OGG / Opus):</b> usa modelos de psicoacústica para descartar detalhes menos audíveis e frequências muito agudas. Reduz o tamanho em 5× a 20×, mas <b>o áudio descartado não volta mais</b>.</li>
  <li><b>Contêiner × Codec:</b> o <em>contêiner</em> é a embalagem do arquivo (ex.: WAV, MP4/M4A, OGG) e o <em>codec</em> é o algoritmo que codifica o som lá dentro (ex.: PCM, AAC, Vorbis, Opus). No MP3, formato e codec têm o mesmo nome.</li></ul></div>

  <div class="panel"><h2>Comparador de tamanhos por duração</h2>
  <div class="row"><label>Duração <input id="cdur" type="range" min="10" max="300" step="10" value="180"><output id="cduro">180 s (3,0 min)</output></label>
   <label>Canais <select id="cch"><option value="2">Estéreo (2 canais)</option><option value="1">Mono (1 canal)</option></select></label></div>
  <div class="barchart" id="barchart"></div>
  <div class="scroll"><table class="cmpt" id="sizetab"></table></div></div>

  <div class="panel"><h2>Laboratório: comparador A/B e corte nos agudos</h2>
  <p id="cbadge" class="badge prov" role="status"></p>
  <div class="row"><label>Áudio de trabalho <select id="csrc"><option value="riff">Riff provisório (navegador)</option><option value="drums">Levada de bateria provisória (navegador)</option><option value="file" disabled>Arquivo carregado pelo usuário</option></select></label>
   <label>Bitrate simulado (lado B) <select id="cbr"><option value="128">MP3 128 kbps (simulação)</option><option value="64" selected>MP3 64 kbps (simulação)</option><option value="32">MP3 32 kbps (simulação)</option></select></label></div>
  <p id="brdesc" class="hint"></p>
  <div class="row"><input type="file" id="cfile" accept="audio/*,.wav,.mp3,.flac,.ogg,.m4a" aria-label="Carregar arquivo de áudio para comparar"></div>
  <p id="cfileinfo" class="hint">Você também pode carregar um arquivo WAV, MP3 ou FLAC do grupo para medir o tamanho real e comparar com o espectro.</p>
  <div class="row"><button class="btn" id="cplay" disabled>Tocar</button>
   <span class="seg" role="group" aria-label="Alternar entre original e comprimido"><button class="chip" id="cmA" aria-pressed="false">A: Original (PCM)</button><button class="chip" id="cmB" aria-pressed="true">B: Comprimido</button></span>
   <button class="btn alt" id="cswap">Alternar A/B</button></div>
  <div class="ctl"><label for="cpos">Posição</label><input id="cpos" type="range" min="0" max="8000" value="0"><output id="cptime">0,0 s</output></div>
  <h3>Espectro de frequências (Original × Simulação com perdas)</h3>
  <canvas id="ccs" width="900" height="270" role="img" aria-label="Espectro do áudio original em azul e da simulação com perdas em laranja"></canvas>
  <p class="hint">Nota: como navegadores não codificam MP3 nativamente sem bibliotecas externas, o lado B aplica em JavaScript o corte espectral e a perda de resolução equivalentes a cada bitrate. O cálculo e a filtragem são reais sobre as amostras.</p></div>

  <div class="panel"><h2>Demonstração real: compressão sem perdas (Lossless)</h2>
  <p>Como um arquivo FLAC consegue diminuir de tamanho sem perder nenhum bit? Ele armazena as <b>diferenças</b> entre amostras vizinhas (em vez do valor absoluto) e usa códigos menores para diferenças pequenas.</p>
  <button class="btn" id="runll" disabled>Comprimir e verificar áudio atual</button>
  <div id="llres" role="status" class="calc2" style="margin-top:.7rem">Clique no botão acima para rodar a codificação Delta + VLQ sobre as amostras reais do áudio carregado.</div></div>

  <div class="panel"><h2>Atividade: escolha o formato ideal</h2>
  <p>Leia cada situação prática e escolha o formato mais adequado.</p>
  <div id="cquiz"></div>
  <p id="cqscore" role="status"></p></div>`;

  const $=s=>el.querySelector(s),$$=s=>el.querySelectorAll(s);
  const eng=AudioEngine.create();
  let pl=null,dead=false,raf=0,mode='B',br=64,drag=false,srcX=null,srcName='',srcProv=true,customFileX=null,customFileName='',specA=null,specB=null,bufB=null,qIdx=0,qHits=0,qDone=0;
  const gen={};

  function updateSizeChart(){
   const sec=+$('#cdur').value,ch=+$('#cch').value;
   $('#cduro').value=sec+' s ('+pt(sec/60,1)+' min)';
   const wav=BASE*2*ch*sec;
   const items=[
    {n:'WAV (44,1 kHz / 16 bits)',b:wav,t:'Sem compressão',cls:''},
    {n:'FLAC (~55% típico)',b:wav*0.55,t:'Sem perdas',cls:'lossless'},
    {n:'MP3 320 kbps',b:320000/8*sec,t:'Com perdas (alta)',cls:'lossy'},
    {n:'MP3 128 kbps',b:128000/8*sec,t:'Com perdas (padrão)',cls:'lossy'},
    {n:'MP3 64 kbps',b:64000/8*sec,t:'Com perdas (baixa)',cls:'lossy'},
    {n:'MP3 32 kbps',b:32000/8*sec,t:'Com perdas (extrema)',cls:'lossy'},
    {n:'MIDI (referência)',b:Math.max(1200,Math.round(sec/60*4096)),t:'Instruções (não é áudio)',cls:'midi'}
   ];
   $('#barchart').innerHTML=items.map(it=>`<div class="barrow"><span>${it.n}</span><div class="bartrack"><div class="barfill ${it.cls}" style="width:${Math.max(1.5,it.b/wav*100)}%"></div></div><span>${kb(it.b)}</span></div>`).join('');
   $('#sizetab').innerHTML='<tr><th>Formato</th><th>Tipo</th><th>Tamanho estimado</th><th>Economia vs WAV</th></tr>'+
    items.map(it=>`<tr><td>${it.n}</td><td>${it.t}</td><td>${kb(it.b)}</td><td>${it.b===wav?'—':pt((1-it.b/wav)*100,1)+'%'}</td></tr>`).join('');
  }

  function simulateLossy(x,kbps){
   const prof=PROFILES[kbps];
   let y=P.fftLowpass(x,BASE,prof.cutoff);
   y=P.quantize(y,prof.bits);
   return y;
  }

  function drawSpec(){
   if(!specA||!specB)return;
   const cv=$('#ccs'),g=cv.getContext('2d'),W=cv.width,H=cv.height,pl0=46,pb=26,pt0=10,w=W-pl0-6,h=H-pb-pt0;
   const ref=Math.max(...specA.p),db=p=>Math.max(-100,10*Math.log10(p/ref+1e-30)),fx=f=>pl0+f/(BASE/2)*w,fy=d=>pt0+(-d/100)*h;
   g.clearRect(0,0,W,H);g.font='13px sans-serif';g.lineWidth=1;g.strokeStyle='#3a2025';g.fillStyle='#8f8080';
   for(let d=0;d>=-100;d-=20){g.beginPath();g.moveTo(pl0,fy(d));g.lineTo(W-6,fy(d));g.stroke();g.fillText(d+' dB',4,fy(d)+4)}
   for(let f=0;f<=22000;f+=2000)g.fillText((f/1000)+'k',fx(f)-8,H-8);
   const curve=(sp,col)=>{g.strokeStyle=col;g.lineWidth=2;g.beginPath();for(let k=0;k<=sp.N/2;k++){const px=fx(k*sp.binHz),py=fy(db(sp.p[k]));k===0?g.moveTo(px,py):g.lineTo(px,py)}g.stroke()};
   curve(specA,'#7fb7d9');curve(specB,'#ffb347');
   const cut=PROFILES[br].cutoff,cx=fx(cut);
   g.setLineDash([6,4]);g.strokeStyle='#efe6d8';g.beginPath();g.moveTo(cx,pt0);g.lineTo(cx,H-pb);g.stroke();g.setLineDash([]);
   g.fillStyle='#efe6d8';g.fillText('Corte ~'+pt(cut/1000,1)+' kHz',Math.min(cx+6,W-130),pt0+14);
   g.fillStyle='#7fb7d9';g.fillText('Original (PCM)',pl0+6,H-pb-6);g.fillStyle='#ffb347';g.fillText('Simulação '+br+' kbps',pl0+115,H-pb-6);
  }

  async function refreshB(){
   if(!srcX)return;
   $('#brdesc').textContent=PROFILES[br].desc;
   await tick();if(dead)return;
   bufB=simulateLossy(srcX,br);
   specB=P.spectrum(bufB,BASE,2048);
   if(pl&&pl.playing)pl.set('B',bufB);
   drawSpec();
  }

  async function loadSrc(id,customX,customName){
   if(pl&&pl.playing)pl.stop();
   $('#cplay').disabled=true;$('#runll').disabled=true;
   await tick();
   if(id==='file'&&(customX||customFileX)){
    if(customX){customFileX=customX;customFileName=customName}
    srcX=customFileX;srcName=customFileName;srcProv=false;
   }
   else if(id==='drums'){if(!gen.drums)gen.drums=await AudioEngine.renderDrums();srcX=gen.drums;srcName='Levada de bateria provisória (8 s)';srcProv=true}
   else{id='riff';if(!gen.riff)gen.riff=await AudioEngine.renderRiff();srcX=gen.riff;srcName='Riff provisório (8 s)';srcProv=true}
   if(dead)return;
   $('#csrc').value=id;
   const b=$('#cbadge');b.className='badge '+(srcProv?'prov':'grp');
   b.innerHTML=srcProv?'<strong>ÁUDIO PROVISÓRIO</strong>: '+esc(srcName)+', gerado pelo navegador.':'<strong>ARQUIVO CARREGADO</strong>: '+esc(srcName);
   const ms=Math.floor(srcX.length/BASE*1000);$('#cpos').max=ms;$('#cpos').value=0;$('#cptime').value='0,0 s';
   specA=P.spectrum(srcX,BASE,2048);
   await refreshB();
   $('#cplay').disabled=false;$('#runll').disabled=false;paintBtns();
  }

  function readFileAsArrayBuffer(file){
   return new Promise((resolve,reject)=>{
    if(typeof FileReader!=='undefined'){
     const reader=new FileReader();
     reader.onload=()=>resolve(reader.result);
     reader.onerror=()=>reject(new Error('Erro ao ler arquivo com FileReader: '+(reader.error?reader.error.message:'erro desconhecido')));
     reader.onabort=()=>reject(new Error('Leitura do arquivo cancelada'));
     reader.readAsArrayBuffer(file);
    }else if(file.arrayBuffer){
     file.arrayBuffer().then(resolve).catch(reject);
    }else{
     reject(new Error('Nenhum método suportado para leitura binária de arquivos neste navegador.'));
    }
   });
  }

  function decodeAudioBuffer(ctx,buf){
   return new Promise((resolve,reject)=>{
    let settled=false;
    try{
     const p=ctx.decodeAudioData(buf.slice(0),dec=>{
      if(!settled){settled=true;resolve(dec)}
     },err=>{
      if(!settled){settled=true;reject(err||new Error('Falha ao decodificar áudio'))}
     });
     if(p&&typeof p.then==='function'){
      p.then(dec=>{if(!settled){settled=true;resolve(dec)}})
       .catch(err=>{if(!settled){settled=true;reject(err||new Error('Falha ao decodificar áudio'))}});
     }
    }catch(syncErr){
     if(!settled){settled=true;reject(syncErr)}
    }
   });
  }

  function paintBtns(){
   $('#cmA').setAttribute('aria-pressed',mode==='A');$('#cmB').setAttribute('aria-pressed',mode==='B');
   $('#cplay').textContent=pl&&pl.playing?'Parar':'Tocar';
  }

  function togglePlay(){
   if(pl&&pl.playing){pl.stop();paintBtns();return}
   if(!srcX||!bufB||!eng.ensure())return;
   if(!pl)pl=eng.player();
   pl.set('A',srcX);pl.set('B',bufB);pl.select(mode);pl.play(+$('#cpos').value/1000);paintBtns();
  }

  $('#cdur').oninput=updateSizeChart;$('#cch').onchange=updateSizeChart;
  $('#cplay').onclick=togglePlay;
  $('#cmA').onclick=()=>{mode='A';if(pl)pl.select('A');paintBtns()};
  $('#cmB').onclick=()=>{mode='B';if(pl)pl.select('B');paintBtns()};
  $('#cswap').onclick=()=>{mode=mode==='A'?'B':'A';if(pl)pl.select(mode);paintBtns()};
  $('#cbr').onchange=()=>{br=+$('#cbr').value;refreshB()};
  $('#csrc').onchange=()=>loadSrc($('#csrc').value);
  $('#cpos').onpointerdown=()=>{drag=true};window.addEventListener('pointerup',()=>{drag=false});
  $('#cpos').oninput=()=>{const v=+$('#cpos').value/1000;$('#cptime').value=pt(v,1)+' s';if(pl)pl.seek(v)};

  $('#cfile').onchange=async()=>{
   const f=$('#cfile').files[0];if(!f)return;
   if(!eng.ensure()){$('#cfileinfo').textContent='Web Audio indisponível neste navegador.';return}
   $('#cfileinfo').textContent='Carregando e decodificando "'+f.name+'"...';
   try{
    const arr=await readFileAsArrayBuffer(f);
    let dec=null;
    try{
     dec=await decodeAudioBuffer(eng.ctx,arr);
    }catch(decErr){
     console.warn('decodeAudioData falhou, tentando decodificador PCM WAV embutido:',decErr);
    }
    if(!dec&&P.decodeWav){
     try{
      const w=P.decodeWav(arr);
      dec={
       numberOfChannels:w.channels,
       sampleRate:w.rate,
       duration:w.duration,
       length:w.frames,
       getChannelData:()=>w.x
      };
     }catch(wavErr){
      throw new Error('Não foi possível decodificar o arquivo. Certifique-se de que é um áudio válido (WAV PCM 8/16/24/32 bits, MP3 ou formato suportado pelo navegador).');
     }
    }
    if(!dec||!dec.length){
     throw new Error('Arquivo de áudio sem amostras decodificáveis.');
    }
    let mono;
    if(dec.numberOfChannels>1){
     const ch0=dec.getChannelData(0),ch1=dec.getChannelData(1);
     mono=new Float32Array(ch0.length);
     for(let i=0;i<ch0.length;i++)mono[i]=(ch0[i]+ch1[i])*0.5;
    }else{
     mono=dec.getChannelData(0);
    }
    const maxFrames=Math.min(mono.length,Math.floor(dec.sampleRate*15));
    const workData=mono.length>maxFrames?mono.subarray(0,maxFrames):mono;
    const x=dec.sampleRate===BASE?Float32Array.from(workData):P.resample(workData,dec.sampleRate,BASE,{cutoff:0.5});
    const wavEq=Math.round(dec.duration*dec.sampleRate*2*dec.numberOfChannels);
    const ratioStr=wavEq>0?pt(f.size/wavEq*100,1)+'% do WAV':'—';
    let infoMsg=`Arquivo "${f.name}": tamanho real ${kb(f.size)} · duração ${pt(dec.duration,2)} s · ${dec.sampleRate} Hz · ${dec.numberOfChannels} canal(is). Equivalente WAV 16-bit: ${kb(wavEq)} (${ratioStr}).`;
    if(dec.duration>15){
     infoMsg+=' (Primeiros 15 s carregados para análise comparativa em tempo real).';
    }
    $('#cfileinfo').textContent=infoMsg;
    const fileOpt=$('#csrc option[value="file"]');
    if(fileOpt)fileOpt.disabled=false;
    await loadSrc('file',x,f.name);
   }catch(e){
    console.error('Erro ao carregar áudio:',e);
    let msg=e.message||'Erro desconhecido na decodificação.';
    if(/não é WAV|blocos fmt|comprimido não é suportado|Profundidade/i.test(msg)){
     msg='Formato WAV incompatível: '+msg+'. Utilize WAV PCM padrão (8, 16, 24 ou 32 bits, descompactado).';
    }else{
     msg='Não foi possível carregar este áudio ('+msg+').';
    }
    $('#cfileinfo').textContent=msg;
   }
  };

  $('#runll').onclick=()=>{
   if(!srcX)return;
   const r=losslessRoundTrip(srcX),saved=(1-r.ratio)*100;
   $('#llres').innerHTML=`<b>Resultado real sobre ${pt(r.samples,0)} amostras (16 bits):</b><br>`+
    `Tamanho original (PCM bruto): <b>${kb(r.rawBytes)}</b> · Comprimido (Delta + VLQ): <b>${kb(r.compBytes)}</b> (${pt(saved,1)}% menor).<br>`+
    `Erro máximo após decodificar de volta: <b>${r.maxErr}</b> — <b>Reconstrução 100% idêntica ao original (sem perdas).</b>`;
  };

  function renderQuiz(){
   if(qIdx>=CASES.length){
    $('#cquiz').innerHTML=`<p><b>Concluído!</b> Você acertou <b>${qHits} de ${CASES.length}</b> cenários (${Math.round(qHits/CASES.length*100)}%).</p><button class="btn" id="cqretry">Refazer atividade</button>`;
    $('#cqretry').onclick=()=>{qIdx=0;qHits=0;qDone=0;$('#cqscore').textContent='';renderQuiz()};
    return;
   }
   const c=CASES[qIdx];
   $('#cquiz').innerHTML=`<p class="qn">Cenário ${qIdx+1} de ${CASES.length}</p><p><b>${esc(c.q)}</b></p><div class="opts">${c.opts.map(o=>`<button class="opt" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div><div id="cfb" aria-live="polite"></div>`;
   $$('#cquiz .opt').forEach(b=>b.onclick=()=>{
    qDone++;const ok=b.dataset.o===c.ans;if(ok)qHits++;
    $$('#cquiz .opt').forEach(x=>{x.disabled=true;if(x.dataset.o===c.ans)x.classList.add('right');else if(x===b)x.classList.add('wrong')});
    $('#cfb').innerHTML=`<p><b>${ok?'Correto!':'Atenção.'}</b> ${esc(c.why)}</p><button class="btn" id="cqnext">${qIdx===CASES.length-1?'Ver resultado':'Próximo cenário'}</button>`;
    $('#cqscore').textContent=`Placar: ${qHits} de ${qDone}`;
    $('#cqnext').onclick=()=>{qIdx++;renderQuiz()};
   });
  }

  function frame(){
   raf=requestAnimationFrame(frame);if(dead)return;
   if(pl&&pl.playing&&!drag){const p=pl.pos();$('#cpos').value=Math.round(p*1000);$('#cptime').value=pt(p,1)+' s'}
  }

  updateSizeChart();renderQuiz();frame();loadSrc('riff');
  return()=>{dead=true;cancelAnimationFrame(raf);if(pl&&pl.playing)pl.stop();eng.close()};
 }
 return{mount,losslessRoundTrip};
})();
