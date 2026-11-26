window.PgEstante=(function(){
 const U=MLU;
 function body(s){
  return `<article class="shbody"><h2 tabindex="-1">${U.esc(s.t)}</h2><p class="lead">${U.esc(s.intro)}</p>
  ${s.b.map(x=>`<h3>${U.esc(x.h)}</h3><p>${U.esc(x.p)}</p>`).join('')}
  <div class="panel calc"><h3>Na prática: a conta</h3><p>${U.esc(s.calc)}</p></div>
  <h3>Termos do glossário</h3><p class="chips">${s.g.map(U.termChip).join('')}</p>
  <h3>Veja nos módulos</h3><p class="chips">${s.m.map(U.modChip).join('')}</p>
  <h3>Fontes consultadas</h3><ol class="src">${s.f.map(U.src).join('')}</ol>
  <p class="hint">Consultadas em ${FONTES_ACESSO}. Os textos acima foram escritos para o Metal Lab com base nessas fontes e não reproduzem trechos delas.</p>
   </article>`;

 }
 function mount(el,sub){
  const S=ESTANTE;let cur=S.find(s=>s.id===sub)||S[0];
  el.innerHTML=`<p class="lead">Seis prateleiras com explicações complementares aos módulos. Escolha um livro.</p>
  <div class="shelf" role="group" aria-label="Assuntos da estante">${S.map((s,i)=>`<button class="book" data-id="${s.id}" style="--c:${s.c};--h:${[150,168,142,176,156,164][i%6]}px" aria-pressed="${s.id===cur.id}" aria-label="${U.esc(s.t)}"><span>${U.esc(s.s)}</span></button>`).join('')}</div><div class="board"></div><div id="sh" aria-live="polite"></div>`;
  const $=s=>el.querySelector(s),$$=s=>el.querySelectorAll(s);
  function show(id,focus){
   cur=S.find(s=>s.id===id);$$('.book').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===id));
   $('#sh').innerHTML=body(cur);if(focus)$('#sh h2').focus({preventScroll:true});
   try{history.replaceState(null,'','#/estante/'+id)}catch(e){}
  }
  $$('.book').forEach(b=>b.onclick=()=>show(b.dataset.id,true));
  show(cur.id,false);
  return()=>{};
 }
 return{mount};
})();
