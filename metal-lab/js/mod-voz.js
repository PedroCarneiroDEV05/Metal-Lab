window.ModVoz=(function(){
 const MAXV=200,MAXLEN=400,SENT='O metal nasceu no palco, mas ganhou o mundo no estúdio.';
 const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const EX={show:'Boa noite, Recife! Preparem os ouvidos, porque o show vai começar!',
  num:'Em 2026, o ingresso custa R$ 3,50. O Dr. Silva usa MIDI e MP3 no estúdio.',
  rato:'O rato roeu a roupa do rei de Roma.',
  en:'Hello, this is Metal Lab, speaking in English.'};
 const CH=[{k:'rate',n:'Velocidade',o:{rate:1.9,pitch:1,volume:1}},{k:'pitch',n:'Tom',o:{rate:1,pitch:0.1,volume:1}},{k:'volume',n:'Volume',o:{rate:1,pitch:1,volume:0.15}}];
 function mount(el){
  const synth=window.speechSynthesis,Utt=window.SpeechSynthesisUtterance,ok=!!(synth&&Utt);
  el.innerHTML=`<p>Aqui o computador fala sem ninguém ter gravado a frase. Entenda como isso acontece, depois digite um texto e mexa nos parâmetros da voz.</p>
  <div class="panel"><h2>Como uma máquina fala</h2>
  <p>Voz sintetizada é fala gerada por software a partir de texto. Em Sistemas Multimídia, é uma mídia sonora criada por instruções, como o MIDI cria música a partir de notas. A diferença: o MIDI descreve notas e a síntese de voz descreve palavras.</p>
  <ol class="pipe"><li><b>Texto.</b> O que você digita.</li>
  <li><b>Normalização.</b> Números, siglas e abreviações viram palavras: "R$ 3,50" vira "três reais e cinquenta centavos".</li>
  <li><b>Fonemas.</b> Cada palavra é convertida nos sons da língua, por regras de pronúncia e dicionários.</li>
  <li><b>Prosódia.</b> O sistema define melodia, ritmo e pausas da frase. É aqui que atuam a velocidade e o tom.</li>
  <li><b>Geração da onda.</b> Um modelo produz a forma de onda: por regras de formantes, juntando pedaços de voz gravada ou com redes neurais.</li>
  <li><b>Áudio digital.</b> O resultado é uma sequência de amostras, com taxa de amostragem e bits, como no módulo do Microfone. Ela segue para o alto-falante.</li></ol>
  <p>Usos: leitores de tela para acessibilidade, assistentes virtuais, navegação por GPS, jogos e audiolivros.</p></div>
  <div class="panel" id="sup" role="status" hidden></div>
  <div class="panel"><h2>Laboratório de voz</h2>
  <label for="txt">Texto para falar</label>
  <textarea id="txt" rows="3" maxlength="${MAXLEN}">${EX.show}</textarea>
  <div class="row"><span id="cnt"></span><span>Exemplos:</span>
   <button class="btn alt" data-ex="show">Frase do show</button><button class="btn alt" data-ex="num">Números e siglas</button><button class="btn alt" data-ex="rato">Trava-língua</button><button class="btn alt" data-ex="en">Outro idioma</button></div>
  <div id="now" class="now" aria-live="off"></div>
  <div class="row"><label for="voice">Voz</label><select id="voice" class="tts"></select></div>
  <div class="ctl"><label for="rate">Velocidade</label><input id="rate" type="range" min="0.5" max="2" step="0.1" value="1"><output id="ro"></output></div>
  <div class="ctl"><label for="pitch">Tom</label><input id="pitch" type="range" min="0" max="2" step="0.1" value="1"><output id="po"></output></div>
  <div class="ctl"><label for="vol">Volume</label><input id="vol" type="range" min="0" max="100" value="100"><output id="vo"></output></div>
  <div class="row"><button class="btn tts" id="speak">Falar</button><button class="btn alt tts" id="pause" disabled>Pausar</button><button class="btn alt tts" id="stop" disabled>Parar</button><button class="btn alt" id="reset">Restaurar padrão</button></div>
  <p id="msg" role="status"></p></div>
  <div class="panel"><h2>Vozes do palco</h2><p>Mesmo texto, parâmetros diferentes. Ouça cada uma e compare.</p>
  <div class="row"><button class="btn alt tts" data-p="1,1,100">Locutor (normal)</button><button class="btn alt tts" data-p="0.7,0.2,100">Vilão grave</button><button class="btn alt tts" data-p="1.5,2,100">Esquilo agudo</button><button class="btn alt tts" data-p="1.8,1,100">Radialista veloz</button></div></div>
  <div class="panel"><h2>Desafio: qual parâmetro mudou?</h2><p>Ouça a frase e descubra o que foi alterado em relação à voz normal.</p>
  <div class="row"><button class="btn tts" id="draw">Sortear e ouvir</button><button class="btn alt tts" id="again" disabled>Ouvir de novo</button></div>
  <div class="row"><button class="btn alt ans" data-k="rate" disabled>Velocidade</button><button class="btn alt ans" data-k="pitch" disabled>Tom</button><button class="btn alt ans" data-k="volume" disabled>Volume</button></div>
  <p id="cres" role="status"></p></div>
  <div class="panel"><h2>O que cada parâmetro faz</h2><ul>
  <li><b>Velocidade (rate).</b> 1 é a fala normal, 0,5 é metade e 2 é o dobro. A API aceita de 0,1 a 10, e usamos de 0,5 a 2 para manter a fala compreensível.</li>
  <li><b>Tom (pitch).</b> De 0 a 2, com 1 natural. Menor soa mais grave e maior soa mais agudo, como a frequência da onda no módulo Amplificador.</li>
  <li><b>Volume.</b> De 0 a 1. É a amplitude do sinal, o mesmo conceito do volume da onda.</li>
  <li><b>Voz.</b> Cada voz tem idioma e sotaque. Texto em português lido por voz inglesa soa errado, porque as regras de fonemas são de outra língua.</li></ul>
  <p>Limites: algumas vozes, em especial as online, ignoram tom ou volume. E a API fala pelo alto-falante, mas não entrega um arquivo de áudio para gravar.</p></div>`;
  const $=s=>el.querySelector(s),$$=s=>el.querySelectorAll(s);
  const txt=$('#txt'),sel=$('#voice'),msg=$('#msg'),now=$('#now');
  let wd=0,cut=0,voices=[],cur=null,state='idle',gotB=false,startT=0,poll=0,tries=0,chal=null,hits=0,total=0,last=null;
  const P=()=>({rate:+$('#rate').value,pitch:+$('#pitch').value,volume:+$('#vol').value/100});
  function labels(){const p=P();$('#ro').value=p.rate.toFixed(1)+'×';$('#po').value=p.pitch.toFixed(1);$('#vo').value=Math.round(p.volume*100)+'%';$('#cnt').textContent=txt.value.length+'/'+MAXLEN}
  function setState(s){state=s;
   $('#speak').disabled=!ok;$('#stop').disabled=!(s==='pending'||s==='speaking'||s==='paused');
   $('#pause').disabled=!(s==='speaking'||s==='paused');$('#pause').textContent=s==='paused'?'Continuar':'Pausar';
   if(s==='idle')now.innerHTML=''}
  function info(t){msg.textContent=t}
  function support(){
   const b=$('#sup');let t='';
   if(!ok)t='Este navegador não oferece síntese de voz (SpeechSynthesis). Use uma versão atual do Chrome, Edge, Safari ou Firefox. O resto do Metal Lab continua funcionando.';
   else if(!voices.length&&tries>=6)t='Nenhuma voz foi encontrada neste dispositivo. Instale uma voz em português nas configurações de idioma do sistema. Você ainda pode tentar falar com a voz padrão do navegador.';
   else if(voices.length&&!voices.some(v=>/^pt/i.test(v.lang)))t='Nenhuma voz em português foi encontrada. Textos em português ficarão com pronúncia estranha. Instale uma voz em português no sistema.';
   if(cut)t+=(t?' ':'')+'Este dispositivo tem '+cut+' vozes. A lista mostra só as '+MAXV+' primeiras, com as de português na frente.';
   b.hidden=!t;b.textContent=t;b.className=t?'panel pending':'panel';
  }
  const rank=v=>/^pt-BR/i.test(v.lang)?0:/^pt/i.test(v.lang)?1:2;
  function fill(){
   if(!ok)return;const keep=sel.value;
   voices=synth.getVoices()||[];
   const all=voices.slice().sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name)),s=all.slice(0,MAXV);cut=all.length>MAXV?all.length:0;
   sel.innerHTML=s.length?s.map(v=>`<option value="${esc(v.voiceURI)}">${esc(v.name)} (${esc(v.lang)})${v.localService?'':' – online'}</option>`).join(''):'<option value="">Voz padrão do navegador</option>';
   if(keep&&s.some(v=>v.voiceURI===keep))sel.value=keep;
   support();
  }
  function showNow(t,i){let j=i;while(j<t.length&&!/\s/.test(t[j]))j++;now.innerHTML=esc(t.slice(0,i))+'<mark>'+esc(t.slice(i,j))+'</mark>'+esc(t.slice(j))}
  function speak(text,o,main){
   if(!ok)return;const t=text.trim();
   if(!t){info('Digite um texto antes de falar.');return}
   clearTimeout(startT);cur=null;synth.cancel();
   const u=new Utt(t),v=voices.find(x=>x.voiceURI===sel.value);
   try{if(v){u.voice=v;u.lang=v.lang}else u.lang='pt-BR'}catch(e){u.lang='pt-BR'}
   u.rate=o.rate;u.pitch=o.pitch;u.volume=o.volume;gotB=false;cur=u;
   u.onstart=()=>{if(cur!==u)return;clearTimeout(startT);setState('speaking');info('Falando...')};
   u.onboundary=e=>{if(cur!==u||(e.name&&e.name!=='word'))return;gotB=true;if(main)showNow(t,e.charIndex)};
   u.onend=()=>{if(cur!==u)return;cur=null;setState('idle');info(main&&!gotB?'Pronto. Esta voz não informa a posição das palavras, por isso nada foi destacado.':'Pronto.')};
   u.onerror=e=>{if(cur!==u)return;cur=null;clearTimeout(startT);setState('idle');
    const c=e&&e.error;
    if(c==='interrupted'||c==='canceled')info('Reprodução interrompida.');
    else if(c==='not-allowed')info('O navegador bloqueou o áudio. Clique em Falar novamente.');
    else if(!voices.length)info('Não há voz de síntese instalada neste dispositivo. Instale uma voz nas configurações de idioma do sistema.');
    else if(c==='synthesis-failed'||c==='synthesis-unavailable'||c==='voice-unavailable'||c==='language-unavailable'||c==='invalid-argument')info('Esta voz não conseguiu falar. Escolha outra voz na lista.');
    else info('Não foi possível falar. Tente outra voz.')};
   setState('pending');info('Preparando a voz...');
   startT=setTimeout(()=>{if(cur===u){cur=null;synth.cancel();setState('idle');info('O navegador não iniciou a fala. Pode não haver voz instalada ou o áudio do site estar bloqueado.')}},4000);
   synth.speak(u);
  }
  function params(r,p,v){$('#rate').value=r;$('#pitch').value=p;$('#vol').value=v;labels()}
  $('#speak').onclick=()=>speak(txt.value,P(),true);
  $('#stop').onclick=()=>{clearTimeout(startT);if(cur){const u=cur;cur=null;synth.cancel();setState('idle');info('Reprodução interrompida.')}};
  $('#pause').onclick=()=>{if(state==='speaking'){synth.pause();setState('paused');info('Pausado.')}else if(state==='paused'){synth.resume();setState('speaking');info('Falando...')}};
  $('#reset').onclick=()=>{params(1,1,100);info('Parâmetros restaurados.')};
  ['#rate','#pitch','#vol'].forEach(s=>$(s).oninput=labels);txt.oninput=labels;
  $$('[data-ex]').forEach(b=>b.onclick=()=>{txt.value=EX[b.dataset.ex];labels();speak(txt.value,P(),true)});
  $$('[data-p]').forEach(b=>b.onclick=()=>{const[a,c,d]=b.dataset.p.split(',').map(Number);params(a,c,d);speak(txt.value,P(),true)});
  function play(){speak(SENT,chal.o,false)}
  $('#draw').onclick=()=>{chal=CH[Math.floor(Math.random()*CH.length)];$('#cres').textContent='';$$('.ans').forEach(b=>b.disabled=false);$('#again').disabled=false;play()};
  $('#again').onclick=()=>{if(chal)play()};
  $$('.ans').forEach(b=>b.onclick=()=>{if(!chal)return;total++;const right=b.dataset.k===chal.k;if(right)hits++;
   $('#cres').textContent=(right?'Acertou! ':'Errou. ')+'O que mudou foi '+chal.n.toLowerCase()+'. Placar: '+hits+' de '+total+'.';
   $$('.ans').forEach(x=>x.disabled=true);$('#again').disabled=true;chal=null});
  if(!ok){$$('.tts,#txt,#rate,#pitch,#vol').forEach(x=>x.disabled=true);support()}
  else{fill();if(synth.addEventListener)synth.addEventListener('voiceschanged',fill);
   poll=setInterval(()=>{tries++;if(!voices.length)fill();else support();if(tries>=6||voices.length)clearInterval(poll)},500)}
  if(ok)wd=setInterval(()=>{if(state==='speaking'&&!synth.speaking&&!synth.pending){cur=null;setState('idle');info('Pronto.')}},1000);
  labels();setState('idle');
  return()=>{clearInterval(wd);clearInterval(poll);clearTimeout(startT);cur=null;if(ok){if(synth.removeEventListener)synth.removeEventListener('voiceschanged',fill);synth.cancel()}};
 }
 return{mount};
})();
