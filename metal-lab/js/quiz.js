window.Quiz=(function(){
 const N=5;
 const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const draw=(bank,n)=>shuffle(bank).slice(0,n);
 function feedback(p){
  if(p===100)return 'Show completo! Você domina o áudio digital do palco aos bits.';
  if(p>=80)return 'Muito bem! Falta pouco. Revise os módulos das perguntas que errou.';
  if(p>=60)return 'Bom resultado. Volte ao palco e reveja os conceitos que escaparam.';
  if(p>=40)return 'Passou perto de alguns conceitos. Estude os módulos e tente de novo.';
  return 'Hora de ensaiar mais. Visite os instrumentos do palco e refaça o quiz.';
 }
 function mount(el){
  let qs,i,hits;
  function start(){
   qs=draw(window.QUIZ_GERAL,N).map(q=>({q:q.q,e:q.e,opts:shuffle(q.o.map((t,k)=>({t,ok:k===0})))}));
   i=0;hits=0;ask();
  }
  function ask(){
   const q=qs[i];
   el.innerHTML=`<p class="qn">Pergunta ${i+1} de ${N}</p><h2>${q.q}</h2><div class="opts">${q.opts.map((o,k)=>`<button class="opt" data-k="${k}">${o.t}</button>`).join('')}</div><div id="fb" aria-live="polite"></div>`;
   el.querySelectorAll('.opt').forEach(b=>b.onclick=()=>answer(+b.dataset.k));
  }
  function answer(k){
   const q=qs[i],ok=q.opts[k].ok;
   if(ok)hits++;
   el.querySelectorAll('.opt').forEach((b,j)=>{b.disabled=true;if(q.opts[j].ok)b.classList.add('right');else if(j===k)b.classList.add('wrong')});
   el.querySelector('#fb').innerHTML=`<p><b>${ok?'Acertou.':'Errou.'}</b> ${q.e}</p><button class="btn" id="next">${i===N-1?'Ver resultado':'Próxima pergunta'}</button>`;
   const nx=el.querySelector('#next');nx.onclick=()=>{++i<N?ask():result()};nx.focus();
  }
  function result(){
   const err=N-hits,pct=Math.round(hits/N*100);
   el.innerHTML=`<h2>Resultado</h2><p class="score" id="pct">${pct}%</p><p id="res">Acertos: <b>${hits}</b> · Erros: <b>${err}</b> · Aproveitamento: <b>${pct}%</b></p><p>${feedback(pct)}</p><button class="btn" id="again">Sortear novas perguntas</button>`;
   el.querySelector('#again').onclick=start;
  }
  start();
  return()=>{};
 }
 function mini(el,id){
  const bank=window.QUIZ_MINI&&window.QUIZ_MINI[id];if(!bank||!bank.length)return;
  let i=0,hits=0;
  const qs=bank.map(q=>({q:q.q,e:q.e,opts:shuffle(q.o.map((t,k)=>({t,ok:k===0})))}));
  function show(){
   if(i>=qs.length){
    el.innerHTML=`<h2>Verificação rápida</h2><p>Você acertou <b>${hits} de ${qs.length}</b> (${Math.round(hits/qs.length*100)}%).</p><button class="btn alt" id="mretry">Tentar novamente</button>`;
    el.querySelector('#mretry').onclick=()=>{i=0;hits=0;show()};return;
   }
   const q=qs[i];
   el.innerHTML=`<h2>Verificação rápida (${i+1}/${qs.length})</h2><p><b>${q.q}</b></p><div class="opts">${q.opts.map((o,k)=>`<button class="opt" data-k="${k}">${o.t}</button>`).join('')}</div><div id="mfb" aria-live="polite"></div>`;
   el.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{
    const ok=q.opts[+b.dataset.k].ok;if(ok)hits++;
    el.querySelectorAll('.opt').forEach((x,j)=>{x.disabled=true;if(q.opts[j].ok)x.classList.add('right');else if(j===+b.dataset.k)x.classList.add('wrong')});
    el.querySelector('#mfb').innerHTML=`<p><b>${ok?'Acertou.':'Errou.'}</b> ${q.e}</p><button class="btn" id="mnext">${i===qs.length-1?'Ver resultado':'Próxima'}</button>`;
    el.querySelector('#mnext').onclick=()=>{i++;show()};
   });
  }
  show();
 }
 return{mount,mini,draw,shuffle,feedback,N};
})();
