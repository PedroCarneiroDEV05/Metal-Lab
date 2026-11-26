
window.ModMidi=(function(){
  const SCALES={pent:{n:'Pentatônica menor de Mi',root:52,iv:[0,3,5,7,10,12,15,17]},phryg:{n:'Mi frígio (som de metal)',root:52,iv:[0,1,3,5,7,8,10,12]},maj:{n:'Dó maior',root:60,iv:[0,2,4,5,7,9,11,12]}};

 const GATES=[[0.5,'Curta (meio passo)'],[1,'Normal (1 passo)'],[2,'Longa (2 passos)'],[4,'Sustentada (4 passos)']];
 const INSTP={piano:0,organ:19,guitar:30,bass:33,synth:81};
 const PRE={galope:{n:'Galope em Mi',sc:'pent',inst:'guitar',bpm:130,c:{0:[0,2,3,4,6,7,8,10,11],3:[12,14],4:[15]}},
  escalada:{n:'Escalada frígia',sc:'phryg',inst:'synth',bpm:110,c:{0:[0],1:[2],2:[4],3:[6],4:[8],5:[10],6:[12],7:[14]}},
  baixo:{n:'Pulso de baixo',sc:'pent',inst:'bass',bpm:100,c:{0:[0,3,6,8,11,14],2:[12]}}};
 const KEYS={a:0,w:1,s:2,e:3,d:4,f:5,t:6,g:7,y:8,h:9,u:10,j:11,k:12,o:13,l:14,p:15,';':16,"'":17};
 const COL=['#ffb347','#7fb7d9','#c2281f','#9bd49b','#d9a0e0'];
 const hex=n=>n.toString(16).toUpperCase().padStart(2,'0');
 const num=(x,d)=>x.toFixed(d).replace('.',',');
 const kb=n=>n<1024?n+' bytes':n<1048576?num(n/1024,1)+' KB':num(n/1048576,1)+' MB';
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const opt=(sel,dr)=>Object.entries(MidiSynth.INST).filter(([k])=>dr||k!=='drums').map(([k,v])=>`<option value="${k}"${k===sel?' selected':''}>${v}</option>`).join('');
 function mount(el){
  el.innerHTML=`<p>Aqui você toca, grava uma sequência e descobre por que um arquivo MIDI é tão diferente de um arquivo de áudio.</p>
  <div class="panel"><h2>O que é MIDI</h2>
  <p>MIDI (Musical Instrument Digital Interface) é uma linguagem para descrever música, criada nos anos 1980 para ligar teclados, sintetizadores e computadores. Um arquivo MIDI não guarda som. Guarda <b>mensagens</b>, como "toque a nota 52 com força 100" e "solte a nota 52". Quem transforma as mensagens em som é um <b>sintetizador</b>, aqui o do seu navegador.</p>
  <ul><li><b>Note On / Note Off:</b> começa e termina uma nota. Leva o número da nota (0 a 127) e a <b>velocity</b> (0 a 127), a força com que a tecla foi tocada. Exemplo em hexadecimal: <code>90 34 64</code> é canal 1, nota 52 (Mi3), velocity 100.</li>
  <li><b>Program Change:</b> troca o instrumento (no padrão General MIDI, de 0 a 127).</li>
  <li><b>Tempo:</b> o andamento, guardado como microssegundos por semínima.</li>
  <li><b>Canais:</b> 16 por cabo, e o canal 10 é reservado à bateria no General MIDI.</li>
  <li><b>Numeração:</b> a nota 60 é o Dó central (Dó4) e a 69 é o Lá4, de 440 Hz. Cada número a mais sobe um semitom.</li></ul>
  <h3>MIDI x áudio digital</h3>
  <div class="scroll"><table class="cmpt"><tr><th></th><th>MIDI</th><th>Áudio digital</th></tr>
  <tr><td>O que guarda</td><td>Instruções: qual nota, quando, quanto tempo, com que força</td><td>Amostras da onda sonora (módulo do Microfone)</td></tr>
  <tr><td>Tamanho</td><td>Bytes por nota</td><td>Dezenas de milhares de amostras por segundo</td></tr>
  <tr><td>Editar</td><td>Muda nota, andamento e instrumento sem perda</td><td>Mudar andamento ou nota exige processamento e altera o som gravado</td></tr>
  <tr><td>Como soa</td><td>Depende do sintetizador que toca</td><td>Sempre igual ao que foi gravado</td></tr>
  <tr><td>Voz e instrumentos reais</td><td>Não guarda</td><td>Guarda</td></tr>
  <tr><td>Bom para</td><td>Composição, ensaio, trilhas</td><td>Gravar riffs, vozes e ambientes</td></tr></table></div>
  <p id="cmp" aria-live="polite"></p></div>
  <div class="panel"><h2>Teclado</h2>
  <div class="row"><label>Instrumento <select id="inst">${opt('piano')}</select></label>
  <label>Oitava <select id="oct"><option value="-1">−1</option><option value="0" selected>0</option><option value="1">+1</option><option value="2">+2</option></select></label></div>
  <div class="ctl"><label for="vel">Velocity (força)</label><input id="vel" type="range" min="20" max="127" value="100"><output id="vo"></output></div>
  <div class="piano" id="piano" role="group" aria-label="Teclado de piano de duas oitavas"></div>
  <p class="hint">Toque com o mouse ou o dedo, ou use o teclado do computador: A S D F G H J K L ; ' (teclas brancas) e W E T Y U O P (pretas).</p>
  <p id="ninfo" role="status">Toque uma tecla.</p>
  <h3>Mensagens MIDI geradas</h3><pre id="log" class="log" aria-live="off">(nenhuma ainda)</pre></div>
  <div class="panel"><h2>Sequenciador</h2>
  <p>Clique nas células para marcar notas em 16 passos (um compasso). Cada linha é uma nota da escala e as colunas são o tempo. Pode mexer enquanto toca.</p>
  <div class="row"><label>Escala <select id="scale">${Object.entries(SCALES).map(([k,v])=>`<option value="${k}">${v.n}</option>`).join('')}</select></label>
  <label>Duração das notas <select id="gate">${GATES.map(([k,v])=>`<option value="${k}"${k===1?' selected':''}>${v}</option>`).join('')}</select></label></div>
  <div class="row"><span>Exemplos:</span>${Object.entries(PRE).map(([k,v])=>`<button class="btn alt" data-pre="${k}">${v.n}</button>`).join('')}</div>
  <div class="ctl"><label for="bpm">Andamento (BPM)</label><input id="bpm" type="range" min="40" max="240" value="120"><output id="bo"></output></div>
  <p class="hint mobhint">Deslize a grade para o lado para ver os 16 passos.</p>
  <div class="scroll"><div class="seq" id="seq"></div></div>
  <div class="row"><button class="btn" id="play">Tocar sequência</button><label><input type="checkbox" id="loop" checked> Repetir</label><button class="btn alt" id="clear">Limpar</button><button class="btn alt" id="dl">Baixar .mid</button></div>
  <p id="rollcap" class="hint"></p>
  <canvas id="roll" width="900" height="180" role="img" aria-label="Piano roll: as notas da música no tempo"></canvas></div>
   <div class="panel"><h2>Carregar arquivo MIDI</h2>

   <p>Escolha um arquivo <code>.mid</code> para visualizar suas faixas, trocar instrumentos e tocar no sintetizador do navegador.</p>

  <div class="row"><input type="file" id="mfile" accept=".mid,.midi,audio/midi,audio/x-midi" aria-label="Escolher arquivo MIDI"></div>
  <p id="fmsg" role="status">Nenhum arquivo carregado.</p><div class="scroll" id="ftracks"></div>
  <div class="row"><label><input type="radio" name="src" value="lab" checked> Mostrar a sequência do laboratório</label><label><input type="radio" name="src" value="file" disabled> Mostrar o arquivo carregado</label><button class="btn" id="fplay" disabled>Tocar arquivo</button></div></div>
  <div class="panel"><h2>Atividades</h2>
  <h3>Desafio da nota</h3><p>O jogo sorteia uma nota MIDI e você acha a tecla. Pode ouvir a nota antes, para treinar o ouvido.</p>
  <div class="row"><button class="btn" id="draw">Sortear nota</button><button class="btn alt" id="hear" disabled>Ouvir a nota</button></div>
  <p id="cres" role="status">Clique em "Sortear nota".</p>
  <h3>Experimente</h3><ul>
  <li>Toque o mesmo trecho com Piano e depois com Guitarra: as mensagens MIDI são as mesmas e só o instrumento mudou. Em áudio gravado seria preciso gravar de novo.</li>
  <li>Mexa no andamento enquanto a sequência toca: no MIDI muda a velocidade sem alterar o tom das notas.</li>
  <li>Troque a escala sem mexer nas células: as posições são as mesmas e as notas mudam.</li>
  <li>Compare o tamanho do MIDI com o do áudio na linha de comparação acima. Depois clique em "Baixar .mid".</li>
  <li>Solte uma tecla e veja o Note Off aparecer nas mensagens.</li></ul></div>`;
  const $=s=>el.querySelector(s),$$=s=>el.querySelectorAll(s);
  const AC=window.AudioContext||window.webkitAudioContext;
  let ctx=null,synth=null,dead=false,held={},ptr={},pl=null,vq=[],raf=0,src='lab',file=null,labBpm=120,lastHead=-1,target=null,hits=0,tot=0,log=[];
  const cells=Array.from({length:8},()=>Array(16).fill(false));
  const inst=()=>$('#inst').value,vel=()=>+$('#vel').value,base=()=>48+12*(+$('#oct').value);
  const pitchOf=r=>{const sc=SCALES[$('#scale').value];return sc.root+12*(+$('#oct').value)+sc.iv[r]};
  function ensure(){
   if(!AC){$('#ninfo').textContent='Este navegador não suporta a Web Audio API, então não há som aqui.';return false}
   if(!ctx){ctx=new AC();synth=MidiSynth.create(ctx);ModMidi._ctx=ctx;ModMidi._synth=synth}
   if(ctx.state==='suspended')ctx.resume();return true;
  }
  function logMsg(on,p,v){
   log.push((on?'Note On ':'Note Off')+'  '+hex(on?0x90:0x80)+' '+hex(p)+' '+hex(on?v:0)+'   canal 1, nota '+p+' ('+MidiIO.name(p)+'), velocity '+(on?v:0));
   if(log.length>6)log.shift();$('#log').textContent=log.join('\n');
  }
  const mark=(p,on)=>{const k=$('#piano [data-p="'+p+'"]');if(k)k.classList.toggle('on',on)};
  function keyDown(p){
   if(held[p]||!ensure())return;
   held[p]=synth.start(inst(),p,vel(),ctx.currentTime);mark(p,true);logMsg(true,p,vel());
   $('#ninfo').textContent=MidiIO.name(p)+': nota MIDI '+p+', '+num(MidiIO.freq(p),1)+' Hz';
   if(target!==null){tot++;const ok=p===target;if(ok)hits++;
    $('#cres').textContent=(ok?'Acertou! ':'Errou. ')+'A nota sorteada era '+target+' ('+MidiIO.name(target)+', '+num(MidiIO.freq(target),1)+' Hz).'+(ok?'':' Você tocou '+p+' ('+MidiIO.name(p)+').')+' Placar: '+hits+' de '+tot+'.';
    target=null;$('#hear').disabled=true}
  }
  function keyUp(p){const h=held[p];if(!h)return;h.off(ctx.currentTime);delete held[p];mark(p,false);logMsg(false,p,0)}
  function releaseAll(){Object.keys(held).forEach(p=>keyUp(+p))}
  function buildPiano(){
   releaseAll();let wh='',bl='',w=0;const b=base();
   for(let i=0;i<24;i++){const p=b+i,pc=p%12,nm=MidiIO.name(p);
    if([1,3,6,8,10].includes(pc))bl+=`<button class="bk" data-p="${p}" style="left:${(w/14*100-2.2).toFixed(2)}%" aria-label="${nm}"></button>`;
    else{wh+=`<button class="wk" data-p="${p}" aria-label="${nm}">${pc===0?nm:''}</button>`;w++}}
   $('#piano').innerHTML='<div class="wks">'+wh+'</div>'+bl;
  }
  $('#piano').onpointerdown=e=>{const k=e.target.closest('[data-p]');if(!k)return;e.preventDefault();ptr[e.pointerId]=+k.dataset.p;keyDown(+k.dataset.p)};
  const up=e=>{const p=ptr[e.pointerId];if(p!=null){delete ptr[e.pointerId];keyUp(p)}};
  const kd=e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target,tg=t.tagName;
   if(tg==='SELECT'||tg==='TEXTAREA'||(tg==='INPUT'&&!['range','checkbox','radio'].includes(t.type)))return;
   const k=e.key.toLowerCase();if(k in KEYS){e.preventDefault();keyDown(base()+KEYS[k])}};
  const ku=e=>{const k=e.key.toLowerCase();if(k in KEYS)keyUp(base()+KEYS[k])};
  window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
  window.addEventListener('keydown',kd);window.addEventListener('keyup',ku);window.addEventListener('blur',releaseAll);
  function buildGrid(){
   let h='<div></div>'+Array.from({length:16},(_,s)=>`<div class="sn${s%4===0?' b':''}">${s+1}</div>`).join('');
   for(let r=7;r>=0;r--){h+=`<div class="rl" data-r="${r}"></div>`;for(let s=0;s<16;s++)h+=`<button class="cell${s%4===0?' b':''}" data-r="${r}" data-s="${s}" aria-pressed="${cells[r][s]}"></button>`}
   $('#seq').innerHTML=h;labels();
  }
  function labels(){
   $$('.rl').forEach(x=>x.textContent=MidiIO.name(pitchOf(+x.dataset.r)));
   $$('.cell').forEach(c=>c.setAttribute('aria-label','Passo '+(+c.dataset.s+1)+', '+MidiIO.name(pitchOf(+c.dataset.r))));
  }
  const paint=()=>$$('.cell').forEach(c=>c.setAttribute('aria-pressed',cells[+c.dataset.r][+c.dataset.s]));
  function songFromGrid(){
   const g=+$('#gate').value,notes=[];
   for(let r=0;r<8;r++)for(let s=0;s<16;s++)if(cells[r][s])notes.push({p:pitchOf(r),s:s*0.25,d:g*0.25,v:vel()});
   return{bpm:+$('#bpm').value,len:4,tracks:[{name:'Laboratório',program:INSTP[inst()]||0,drum:false,notes}]};
  }
  function getSong(){return src==='file'&&file?{bpm:+$('#bpm').value,len:file.song.len,tracks:file.song.tracks}:songFromGrid()}
  const instFor=i=>src==='file'&&file?(file.mute[i]?null:file.inst[i]):inst();
  function updateCmp(){
   const s=songFromGrid(),n=s.tracks[0].notes.length;
   if(!n){$('#cmp').textContent='Marque notas no sequenciador para comparar o tamanho do MIDI com o do áudio.';return}
   const mb=MidiIO.write(s).length,sec=s.len*60/s.bpm,wb=Math.round(sec*44100*2)+44;
   $('#cmp').textContent='Sua sequência tem '+n+' notas e dura '+num(sec,1)+' s. Como arquivo MIDI ocupa '+kb(mb)+'. Como áudio WAV mono, 44,1 kHz e 16 bits, ocuparia '+kb(wb)+', cerca de '+Math.round(wb/mb)+' vezes mais.';
  }
  function preview(p){if(!ensure())return;const v=synth.start(inst(),p,vel(),ctx.currentTime);v.off(ctx.currentTime+0.25)}
  function drawRoll(pos){
   const cv=$('#roll'),g=cv.getContext('2d'),W=cv.width,H=cv.height,song=src==='file'&&file?file.song:songFromGrid();
   g.clearRect(0,0,W,H);g.strokeStyle='#3a2025';g.lineWidth=1;
   for(let b=0;b<=song.len;b++){const x=b/song.len*W;g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke()}
   let lo=127,hi=0,cnt=0;song.tracks.forEach(t=>t.notes.forEach(n=>{cnt++;if(n.p<lo)lo=n.p;if(n.p>hi)hi=n.p}));
   if(!cnt){g.fillStyle='#7fb7d9';g.font='bold 24px sans-serif';g.fillText('Marque células no sequenciador para ver as notas aqui.',20,H/2)}
   else{lo-=1;hi+=1;const nh=Math.max(3,Math.min(14,(H-8)/(hi-lo+1)));
    song.tracks.forEach((t,i)=>{g.globalAlpha=src==='file'&&file&&file.mute[i]?0.2:1;g.fillStyle=COL[i%COL.length];
     t.notes.forEach(n=>g.fillRect(n.s/song.len*W,H-4-(n.p-lo+1)*nh,Math.max(3,n.d/song.len*W-1),nh-1))});g.globalAlpha=1}
   if(pos!=null){g.fillStyle='#efe6d8';g.fillRect(pos/song.len*W,0,2,H)}
   $('#rollcap').textContent=src==='file'&&file?'Mostrando: '+file.label+'.':'Mostrando: a sequência do laboratório.';
  }
  function head(s){if(s===lastHead)return;lastHead=s;$$('.cell.head').forEach(c=>c.classList.remove('head'));if(s>=0)$$('.cell[data-s="'+s+'"]').forEach(c=>c.classList.add('head'))}
  const mkEv=song=>song.tracks.flatMap((t,i)=>t.notes.map(n=>({p:n.p,s:n.s,d:n.d,v:n.v,tr:i}))).sort((a,b)=>a.s-b.s);
  const beatAt=t=>pl.b0+(t-pl.t0)*pl.bpm/60,timeAt=b=>pl.t0+(b-pl.b0)*60/pl.bpm;
  function setBtn(){$('#play').textContent=pl&&pl.src==='lab'?'Parar':'Tocar sequência';$('#fplay').textContent=pl&&pl.src==='file'?'Parar':'Tocar arquivo'}
  function schedule(e,b){
   const i=instFor(e.tr);if(!i)return;const t=timeAt(b),dur=e.d*60/pl.bpm,v=synth.start(i,e.p,e.v,t);v.off(t+dur);pl.voices.push({v,end:t+dur+0.5});
   if(pl.src==='lab'){vq.push({t,fn:()=>logMsg(true,e.p,e.v)},{t:t+dur,fn:()=>logMsg(false,e.p,0)});vq.sort((a,c)=>a.t-c.t)}
  }
  function tick(){
   if(!pl)return;const now=ctx.currentTime,cb=beatAt(now),win=cb+0.2*pl.bpm/60;pl.until=win;
   pl.voices=pl.voices.filter(x=>x.end>now);
   for(;;){
    if(pl.cursor<pl.ev.length){const e=pl.ev[pl.cursor],b=e.s+pl.loopN*pl.len;if(b>=win)break;schedule(e,b);pl.cursor++}
    else if($('#loop').checked&&(pl.loopN+1)*pl.len<win){pl.loopN++;pl.cursor=0}
    else break;
   }
   if(!$('#loop').checked&&pl.cursor>=pl.ev.length&&cb>=pl.loopN*pl.len+pl.end+0.5)stopPlay();
  }
  function refresh(){ 
   if(!pl||pl.src!=='lab')return;pl.song=songFromGrid();pl.ev=mkEv(pl.song);
   const i=pl.ev.findIndex(e=>e.s+pl.loopN*pl.len>=pl.until);pl.cursor=i<0?pl.ev.length:i;
   pl.end=pl.ev.reduce((m,e)=>Math.max(m,e.s+e.d),0);
  }
  function play(){
   if(!ensure())return;stopPlay();const song=getSong(),ev=mkEv(song);
   pl={src,song,ev,cursor:0,loopN:0,len:song.len,bpm:+$('#bpm').value,t0:ctx.currentTime+0.08,b0:0,until:0,voices:[],end:ev.reduce((m,e)=>Math.max(m,e.s+e.d),0)};
   setBtn();pl.timer=setInterval(tick,25);tick();
  }
  function stopPlay(){
   if(!pl)return;clearInterval(pl.timer);pl.voices.forEach(x=>x.v.kill());pl=null;vq=[];setBtn();head(-1);drawRoll(null);
  }
  function toggle(s){if(pl&&pl.src===s){stopPlay();return}if(src!==s)setSrc(s);play()}
  function frame(){
   raf=requestAnimationFrame(frame);if(!ctx||!pl)return;
   const now=ctx.currentTime;while(vq.length&&vq[0].t<=now)vq.shift().fn();
   const cb=beatAt(now),pos=Math.max(0,((cb%pl.len)+pl.len)%pl.len);drawRoll(pos);if(pl.src==='lab')head(Math.floor(pos/0.25));
  }
  function changed(){updateCmp();refresh();if(!pl)drawRoll(null)}
  function setSrc(s){
   if(s==='file'&&!file)return;if(src===s)return;stopPlay();
   if(src==='lab')labBpm=+$('#bpm').value;src=s;
   $('#bpm').value=s==='file'?Math.min(240,Math.max(40,Math.round(file.song.bpm))):labBpm;$('#bo').value=$('#bpm').value+' BPM';
   $$('[name=src]').forEach(r=>r.checked=r.value===s);drawRoll(null);
  }
  $('#seq').onclick=e=>{const c=e.target.closest('.cell');if(!c)return;const r=+c.dataset.r,s=+c.dataset.s;
   if(src==='file')setSrc('lab');cells[r][s]=!cells[r][s];c.setAttribute('aria-pressed',cells[r][s]);if(cells[r][s])preview(pitchOf(r));changed()};
  $('#inst').onchange=()=>{changed()};
  $('#oct').onchange=()=>{buildPiano();labels();changed()};
  $('#scale').onchange=()=>{labels();changed()};
  $('#gate').onchange=changed;
  $('#vel').oninput=()=>{$('#vo').value=vel();changed()};
  $('#bpm').oninput=()=>{const b=+$('#bpm').value;$('#bo').value=b+' BPM';if(pl){const n=ctx.currentTime;pl.b0=beatAt(n);pl.t0=n;pl.bpm=b}updateCmp()};
  $('#play').onclick=()=>toggle('lab');$('#fplay').onclick=()=>toggle('file');
  $('#clear').onclick=()=>{cells.forEach(r=>r.fill(false));paint();changed()};
  $('#dl').onclick=()=>{const by=MidiIO.write(songFromGrid()),a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob([by],{type:'audio/midi'}));a.download='metal-lab-sequencia.mid';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
  $$('[data-pre]').forEach(b=>b.onclick=()=>{const p=PRE[b.dataset.pre];if(src==='file')setSrc('lab');
   $('#scale').value=p.sc;$('#inst').value=p.inst;$('#bpm').value=p.bpm;$('#bo').value=p.bpm+' BPM';
   cells.forEach(r=>r.fill(false));Object.entries(p.c).forEach(([r,ss])=>ss.forEach(s=>cells[+r][s]=true));paint();labels();changed();if(pl)pl.bpm=p.bpm});
  $('#draw').onclick=()=>{target=base()+Math.floor(Math.random()*24);$('#hear').disabled=false;$('#cres').textContent='Toque no teclado a nota MIDI '+target+'.'};
  $('#hear').onclick=()=>{if(target!==null&&ensure()){const v=synth.start(inst(),target,vel(),ctx.currentTime);v.off(ctx.currentTime+0.6)}};
  function loadBuf(buf,label,size){
   try{
    const s=MidiIO.parse(buf);if(!s.tracks.length)throw new Error('O arquivo é MIDI, mas não tem notas.');
    stopPlay();file={song:s,label,inst:s.tracks.map(t=>MidiSynth.programToInst(t.program,t.drum)),mute:s.tracks.map(()=>false),size};
    const total=s.tracks.reduce((a,t)=>a+t.notes.length,0);
    $('#fmsg').textContent=label+': formato '+s.info.format+', '+s.tracks.length+' faixa(s), '+s.bpm+' BPM, '+total+' notas, cerca de '+num(s.len*60/s.bpm,1)+' s, '+kb(size)+'.'+(s.info.tempoChanges?' Aviso: o arquivo muda de andamento no meio, e o Metal Lab usa só o primeiro.':'');
    $('#ftracks').innerHTML='<table class="cmpt"><tr><th>Faixa</th><th>Tipo</th><th>Notas</th><th>Instrumento</th><th>Silenciar</th></tr>'+s.tracks.map((t,i)=>
     `<tr><td>${esc(t.name)}</td><td>${t.drum?'Bateria (canal 10)':'Canal '+(t.channel+1)}</td><td>${t.notes.length}</td><td><select data-i="${i}" class="fi" aria-label="Instrumento da faixa ${i+1}">${opt(file.inst[i],true)}</select></td><td><input type="checkbox" class="fm" data-i="${i}" aria-label="Silenciar faixa ${i+1}"></td></tr>`).join('')+'</table>';
    $$('.fi').forEach(x=>x.onchange=()=>{file.inst[+x.dataset.i]=x.value});
    $$('.fm').forEach(x=>x.onchange=()=>{file.mute[+x.dataset.i]=x.checked;if(!pl)drawRoll(null)});
    $('[name=src][value=file]').disabled=false;$('#fplay').disabled=false;setSrc('file');
   }catch(e){$('#fmsg').textContent='Não foi possível usar o arquivo: '+e.message}
  }
  $('#mfile').onchange=async()=>{const f=$('#mfile').files[0];if(!f)return;
   if(f.size>1048576){$('#fmsg').textContent='O arquivo tem mais de 1 MB e não será carregado.';return}
   loadBuf(await f.arrayBuffer(),f.name,f.size)};
  $$('[name=src]').forEach(r=>r.onchange=()=>setSrc(r.value));
  buildPiano();buildGrid();$('#vo').value=vel();$('#bo').value='120 BPM';updateCmp();drawRoll(null);setBtn();frame();
  return()=>{dead=true;stopPlay();Object.keys(held).forEach(p=>{try{held[p].off(ctx.currentTime)}catch(e){}});cancelAnimationFrame(raf);
   window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);window.removeEventListener('keydown',kd);window.removeEventListener('keyup',ku);window.removeEventListener('blur',releaseAll);
   if(ctx)ctx.close();ModMidi._ctx=ModMidi._synth=null};
 }
 return{mount,_ctx:null,_synth:null};
})();
