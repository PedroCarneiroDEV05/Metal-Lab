window.MLU=(function(){
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const coll=new Intl.Collator('pt-BR',{sensitivity:'base'});
 const mod=id=>MODULES.find(m=>m.id===id);
 const modChip=id=>{const m=mod(id);if(!m)return '';
  return m.status==='ready'?`<a class="chip" href="#/m/${m.id}">${esc(m.name)}: ${esc(m.topic)}</a>`:`<span class="chip off" title="Este módulo será construído nas próximas etapas">${esc(m.name)} (em breve)</span>`};
 const termChip=id=>{const t=GLOSSARIO.find(x=>x.id===id);return t?`<a class="chip" href="#/glossario/${t.id}">${esc(t.t)}</a>`:''};
 const src=id=>{const f=FONTES[id];return f?`<li><a href="${f.u}" target="_blank" rel="noopener noreferrer">${esc(f.t)}</a>. ${esc(f.o)}. <span class="hint">${esc(f.n)}.</span></li>`:''};
 const years=p=>p.b&&p.b!==p.a?p.a+'–'+p.b:String(p.a);
 const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 return{esc,norm,coll,mod,modChip,termChip,src,years,reduce};
})();
