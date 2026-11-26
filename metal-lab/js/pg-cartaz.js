window.PgCartaz=(function(){
 const U=MLU,H=HISTORIA;
 function lk(l){const[k,id]=l.split(':');if(k==='m')return U.modChip(id);if(k==='g')return U.termChip(id);
  if(k==='e'){const s=ESTANTE.find(x=>x.id===id);return s?`<a class="chip" href="#/estante/${s.id}">Estante: ${U.esc(s.t)}</a>`:''}return ''}
 function card(p){
  return `<li class="per" id="per-${p.id}"><div class="pc"><div class="yr">${U.years(p)}</div><h2 tabindex="-1">${U.esc(p.t)}</h2>
  <p>${U.esc(p.ctx)}</p><h3>Como soava</h3><ul>${p.car.map(c=>`<li>${U.esc(c)}</li>`).join('')}</ul>
  <h3>Marcos</h3><p>${U.esc(p.marcos)}</p>
  <div class="tech"><h3>Tecnologia de gravação</h3><p>${U.esc(p.tec)}</p><p class="chips">${p.lk.map(lk).join('')}</p></div></div></li>`;
 }
 function mount(el){
  const P=H.periodos;let dead=false,io=null;
  const nfont=H.fontes.reduce((a,g)=>a+g[1].length,0);
  el.innerHTML=`<header class="poster"><svg viewBox="0 0 60 44" aria-hidden="true"><path d="M34 2L18 24h11l-5 18 20-25H33z"/></svg><p class="pk">HEAVY METAL</p><p class="pyr">${P[0].a} → ${P[P.length-1].a}</p><p>Da vibração da guitarra ao arquivo digital: como o estilo e a tecnologia de gravação evoluíram juntos.</p></header>
  <p class="hint">${U.esc(H.nota)}</p>
  <nav class="tl-nav" aria-label="Ir para um período">${P.map(p=>`<button class="chip" data-p="${p.id}" aria-label="${U.esc(p.t)}, ${U.years(p)}">${U.years(p)}</button>`).join('')}</nav>
  <div class="row"><label><input type="checkbox" id="tech" checked> Mostrar a linha da tecnologia de gravação</label></div>
  <ol class="tl" id="tl">${P.map(card).join('')}</ol>
  <details class="panel" id="fontes"><summary>Fontes consultadas para este cartaz (${nfont})</summary>
   ${H.fontes.map(g=>`<h3>${U.esc(g[0])}</h3><ol class="src">${g[1].map(U.src).join('')}</ol>`).join('')}
   <p class="hint">Consultadas em ${FONTES_ACESSO}. Parte das fontes é jornalismo musical e enciclopédia colaborativa: para trabalhos acadêmicos, confira os fatos também em fontes primárias.</p></details>`;

  const $=s=>el.querySelector(s),$$=s=>el.querySelectorAll(s);
  const mark=id=>$$('.tl-nav .chip').forEach(c=>{if(c.dataset.p===id)c.setAttribute('aria-current','true');else c.removeAttribute('aria-current')});
  $$('.tl-nav .chip').forEach(c=>c.onclick=()=>{const t=$('#per-'+c.dataset.p);mark(c.dataset.p);
   t.scrollIntoView({behavior:U.reduce()?'auto':'smooth',block:'start'});t.querySelector('h2').focus({preventScroll:true})});
  $('#tech').onchange=()=>$('#tl').classList.toggle('notech',!$('#tech').checked);
  if('IntersectionObserver' in window){io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)mark(e.target.id.slice(4))}),{rootMargin:'-35% 0px -60% 0px'});$$('.per').forEach(x=>io.observe(x))}
  return()=>{dead=true;if(io)io.disconnect()};
 }
 return{mount};
})();
