window.PgGlossario=(function(){
 const U=MLU;
 function mount(el,sub){
  const T=GLOSSARIO.slice().sort((a,b)=>U.coll.compare(a.t,b.t));
  T.forEach(t=>{t._h=U.norm(t.t+' '+(t.a||'')+' '+t.d)});
  let q='',mf='all';
  el.innerHTML=`<p class="lead">${T.length} termos usados nos módulos, em ordem alfabética. Pesquise, filtre por módulo ou siga os links entre os termos.</p>
  <div class="gl-tools"><label for="q">Buscar termo</label><input id="q" type="search" placeholder="Ex.: frequência, MIDI, bit" autocomplete="off"><span id="cnt" aria-live="polite"></span></div>
  <div class="row" id="mf" role="group" aria-label="Filtrar por módulo"><button class="chip" data-m="all" aria-pressed="true">Todos</button>${MODULES.map(m=>`<button class="chip" data-m="${m.id}" aria-pressed="false">${U.esc(m.name)}${m.status==='ready'?'':' (em breve)'}</button>`).join('')}</div>
  <nav class="az" id="az" aria-label="Índice alfabético"></nav><div id="list"></div>`;
  const $=s=>el.querySelector(s),$$=s=>el.querySelectorAll(s);
  const letter=t=>U.norm(t.t).charAt(0).toUpperCase();
  const item=t=>`<article class="term" id="t-${t.id}" tabindex="-1"><h3>${U.esc(t.t)}</h3><p>${U.esc(t.d)}</p><p class="meta">${t.m.length?'<span class="ml">Módulos:</span> '+t.m.map(U.modChip).join(''):''}${t.v.length?'<br><span class="ml">Veja também:</span> '+t.v.map(U.termChip).join(''):''}</p></article>`;
  function render(){
   const words=U.norm(q).split(/\s+/).filter(Boolean);
   const F=T.filter(t=>(mf==='all'||t.m.includes(mf))&&words.every(w=>t._h.includes(w)));
   const L=[...new Set(F.map(letter))];
   $('#cnt').textContent=F.length+' de '+T.length+' termos';
   $('#az').innerHTML=L.map(l=>`<button class="az-b" data-l="${l}" aria-label="Ir para a letra ${l}">${l}</button>`).join('');
   $('#list').innerHTML=F.length?L.map(l=>`<section class="lt" id="L-${l}" aria-labelledby="h-${l}"><h2 class="ltr" id="h-${l}">${l}</h2>${F.filter(t=>letter(t)===l).map(item).join('')}</section>`).join('')
    :`<p class="empty">Nenhum termo encontrado${q?' para “'+U.esc(q)+'”':''}. Tente outra palavra ou limpe a busca e o filtro.</p><button class="btn alt" id="clr">Limpar busca e filtro</button>`;
   $$('.az-b').forEach(b=>b.onclick=()=>{const s=$('#L-'+b.dataset.l);s.scrollIntoView({behavior:U.reduce()?'auto':'smooth',block:'start'})});
   const c=$('#clr');if(c)c.onclick=()=>{q='';mf='all';$('#q').value='';$$('#mf .chip').forEach(x=>x.setAttribute('aria-pressed',x.dataset.m==='all'));render()};
  }
  $('#q').oninput=()=>{q=$('#q').value;render()};
  $$('#mf .chip').forEach(b=>b.onclick=()=>{mf=b.dataset.m;$$('#mf .chip').forEach(x=>x.setAttribute('aria-pressed',x===b));render()});
  render();
  if(sub){const e=$('#t-'+sub);if(e){e.scrollIntoView({block:'center'});e.classList.add('flash');e.focus({preventScroll:true})}}
  return()=>{};
 }
 return{mount};
})();
