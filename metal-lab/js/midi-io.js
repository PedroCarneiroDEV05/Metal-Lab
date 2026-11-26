
(function(g){
 const NAMES=['Dó','Dó#','Ré','Ré#','Mi','Fá','Fá#','Sol','Sol#','Lá','Lá#','Si'];
 const name=n=>NAMES[n%12]+(Math.floor(n/12)-1);
 const freq=n=>440*Math.pow(2,(n-69)/12);
 const vlq=n=>{const b=[n&127];while((n>>=7)>0)b.unshift((n&127)|128);return b};
 function write(song){
  const PPQ=480,u32=n=>[n>>>24&255,n>>>16&255,n>>>8&255,n&255],u16=n=>[n>>8&255,n&255];
  const trk=b=>[0x4d,0x54,0x72,0x6b,...u32(b.length),...b];
  const us=Math.round(60000000/song.bpm);
  const tracks=[trk([0,0xff,0x51,3,us>>16&255,us>>8&255,us&255,0,0xff,0x2f,0])];
  let ch=0;
  song.tracks.forEach(t=>{
   let c;if(t.drum)c=9;else{if(ch===9)ch++;c=Math.min(ch,15);ch++}
   const ev=[];
   t.notes.forEach(n=>{const on=Math.round(n.s*PPQ),off=Math.max(on+1,Math.round((n.s+n.d)*PPQ)),v=Math.max(1,Math.min(127,n.v|0));ev.push([on,1,n.p,v],[off,0,n.p,0])});
   ev.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
   const b=[0,0xc0|c,(t.program||0)&127];let last=0;
   ev.forEach(e=>{b.push(...vlq(e[0]-last),(e[1]?0x90:0x80)|c,e[2],e[3]);last=e[0]});
   b.push(0,0xff,0x2f,0);tracks.push(trk(b));
  });
  return Uint8Array.from([0x4d,0x54,0x68,0x64,0,0,0,6,...u16(1),...u16(tracks.length),...u16(PPQ),...tracks.flat()]);
 }
 function parse(buf){
  const d=new DataView(buf),u8=new Uint8Array(buf);
  const str=(o,n)=>String.fromCharCode(...u8.slice(o,o+n));
  if(buf.byteLength<14||str(0,4)!=='MThd')throw new Error('Este arquivo não é um MIDI válido (cabeçalho MThd ausente).');
  const fmt=d.getUint16(8),nt=d.getUint16(10),div=d.getUint16(12);
  if(div&0x8000)throw new Error('MIDI com tempo em SMPTE não é suportado. Exporte com tempo em semínimas (PPQ).');
  if(!div)throw new Error('Arquivo MIDI com divisão de tempo inválida.');
  let p=8+d.getUint32(4),usq=null,tempoChanges=0,ti=0;const tracks=[];
  while(p+8<=buf.byteLength){
   const id=str(p,4),len=d.getUint32(p+4);
   if(id==='MTrk'){
    ti++;let q=p+8;const end=Math.min(p+8+len,buf.byteLength);
    let tick=0,run=0,tname='';const open={},notes=[],prog={};
    const rd=()=>{let v=0,b;do{b=u8[q++];v=(v<<7)|(b&127)}while((b&128)&&q<end);return v};
    while(q<end){
     tick+=rd();let s=u8[q];
     if(s===0xff){const type=u8[q+1];q+=2;const l=rd();
      if(type===0x51&&l===3){const v=(u8[q]<<16)|(u8[q+1]<<8)|u8[q+2];if(usq===null)usq=v;else if(v!==usq)tempoChanges++}
      if(type===0x03)tname=str(q,l);
      q+=l;continue}
     if(s===0xf0||s===0xf7){q++;q+=rd();continue}
     if(s&128){run=s;q++}else s=run;
     const k=s>>4,c=s&15,a=u8[q++];
     if(k===0xc){if(!(c in prog))prog[c]=a;continue}
     if(k===0xd)continue;
     const b=u8[q++],key=c+':'+a;
     if(k===0x9&&b>0)(open[key]||(open[key]=[])).push({s:tick,v:b});
     else if(k===0x8||k===0x9){const st=open[key]&&open[key].shift();if(st)notes.push({c,p:a,s:st.s,e:tick,v:st.v})}
    }
    Object.keys(open).forEach(key=>open[key].forEach(st=>{const[c,pp]=key.split(':').map(Number);notes.push({c,p:pp,s:st.s,e:Math.max(st.s+1,tick),v:st.v})}));
    const chs=[...new Set(notes.map(n=>n.c))].sort((x,y)=>x-y);
    chs.forEach(c=>tracks.push({name:(tname||'Faixa '+ti)+(chs.length>1?' (canal '+(c+1)+')':''),drum:c===9,program:prog[c]||0,channel:c,
     notes:notes.filter(n=>n.c===c).sort((x,y)=>x.s-y.s).map(n=>({p:n.p,s:n.s/div,d:Math.max(0.03,(n.e-n.s)/div),v:n.v}))}));
   }
   p+=8+len;
  }
  const bpm=usq?Math.round(60000000/usq*10)/10:120;
  let len=1;tracks.forEach(t=>t.notes.forEach(n=>{len=Math.max(len,Math.ceil(n.s+n.d))}));
  return{bpm,len,tracks,info:{format:fmt,division:div,chunks:nt,tempoChanges}};
 }
 const api={write,parse,name,freq,NAMES};
 g.MidiIO=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
