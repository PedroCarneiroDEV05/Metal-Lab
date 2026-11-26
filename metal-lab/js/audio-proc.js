(function(global){
  const BASE = 44100;

  function clamp(v){return Math.max(-1, Math.min(1, v))}

  function sinc(x){return x === 0 ? 1 : Math.sin(Math.PI*x)/(Math.PI*x)}

  function fftFilterResample(x,inRate,outRate){
    let n=1;while(n<x.length)n*=2;
    const re=new Float64Array(n),im=new Float64Array(n);
    re.set(x);
    fft(re,im,false);
    const cutoff=Math.floor(n*outRate/(2*inRate));
    for(let k=cutoff+1;k<n-cutoff;k++)re[k]=im[k]=0;
    fft(re,im,true);
    const y=new Float32Array(Math.floor(x.length*outRate/inRate));
    for(let i=0;i<y.length;i++){
      const t=i*inRate/outRate,p=Math.floor(t),f=t-p;
      y[i]=clamp(re[p]*(1-f)+(p+1<n?re[p+1]*f:0));
    }
    return y;
  }

  function fftLowpass(x,rate,cutoff){
    let n=1;while(n<x.length)n*=2;
    const re=new Float64Array(n),im=new Float64Array(n);
    re.set(x);fft(re,im,false);
    const b=Math.floor(n*cutoff/rate);
    for(let k=b+1;k<n-b;k++)re[k]=im[k]=0;
    fft(re,im,true);
    const y=new Float32Array(x.length);for(let i=0;i<y.length;i++)y[i]=clamp(re[i]);
    return y;
  }

  function fft(re,im,inverse){
    const n=re.length;
    for(let i=1,j=0;i<n;i++){
      let bit=n>>1;while(j&bit){j^=bit;bit>>=1}j^=bit;
      if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}
    }
    for(let len=2;len<=n;len<<=1){
      const ang=(inverse?2:-2)*Math.PI/len;
      const wr=Math.cos(ang),wi=Math.sin(ang);
      for(let i=0;i<n;i+=len){
        let vr=1,vi=0;
        for(let j=0;j<len/2;j++){
          const a=i+j,b=a+len/2;
          const tr=vr*re[b]-vi*im[b],ti=vr*im[b]+vi*re[b];
          re[b]=re[a]-tr;im[b]=im[a]-ti;re[a]+=tr;im[a]+=ti;
          const nr=vr*wr-vi*wi;vi=vr*wi+vi*wr;vr=nr;
        }
      }
    }
    if(inverse){for(let i=0;i<n;i++){re[i]/=n;im[i]/=n}}
  }

  function resample(x, inRate, outRate, opts){
    opts=opts||{};
    const cutoff=opts.cutoff||0.5;
    if(!x || !x.length || inRate<=0 || outRate<=0)return new Float32Array(0);
    if(inRate===outRate){const y=new Float32Array(x.length);y.set(x);return y}
    const y=new Float32Array(Math.floor(x.length*outRate/inRate));
    if(outRate>inRate){
      for(let n=0;n<y.length;n++){
        const t=n*inRate/outRate,p=Math.floor(t),f=t-p;
        y[n]=x[p]*(1-f)+(p+1<x.length?x[p+1]*f:0);
      }
      return y;
    }
    if(cutoff<1)return fftFilterResample(x,inRate,outRate);
    const fc=outRate/(2*inRate)*cutoff*2;
    const taps=401,center=(taps-1)/2;
    if(cutoff>=1){
      for(let n=0;n<y.length;n++){
        const t=n*inRate/outRate,p=Math.floor(t),f=t-p;
        y[n]=clamp((x[p]*(1-f)+(p+1<x.length?x[p+1]*f:0)));
      }
      return y;
    }
    for(let n=0;n<y.length;n++){
      const t=n*inRate/outRate;
      let sum=0,weight=0;
      for(let k=0;k<taps;k++){
        const d=t+(k-center);
        const i=Math.floor(d),f=d-i;
        if(i>=-1 && i<x.length){
          const pos=d-t;
          const lowPass=2*fc*sinc(2*fc*pos);
          const hann=0.5+0.5*Math.cos(Math.PI*(k-center)/center);
          const w=lowPass*hann;
          const v=i>=0&&i<x.length?(x[i]*(1-f)+(i+1<x.length?x[i+1]*f:0)):0;
          sum+=v*w;weight+=w;
        }
      }
      y[n]=clamp(weight?sum/weight:0);
    }
    return y;
  }

  function fit(x,n){
    if(!n)return new Float32Array(0);
    const y=new Float32Array(n);
    if(!x.length)return y;
    for(let i=0;i<n;i++){
      const t=x.length===1?0:i*(x.length-1)/(n-1);
      const p=Math.floor(t),f=t-p;
      y[i]=x[p]*(1-f)+(p+1<x.length?x[p+1]*f:0);
    }
    return y;
  }

  function quantize(x,bits){
    const y=new Float32Array(x.length);
    if(bits>=16){
      const levels=65536,step=2/(levels-1);
      for(let i=0;i<x.length;i++)y[i]=clamp(Math.round((clamp(x[i])+1)/step)*step-1);
      return y;
    }
    const levels=Math.pow(2,bits),step=2/(levels-1);
    for(let i=0;i<x.length;i++)y[i]=clamp(Math.round((clamp(x[i])+1)/step)*step-1);
    return y;
  }

  function distinct(x){
    const seen=new Set();
    for(let i=0;i<x.length;i++){if(seen.size>=Math.pow(2,16)+1)break;seen.add(Math.fround(x[i]).toPrecision(9))}
    return seen.size;
  }

  function process(x,inRate,outRate,bits,antiAlias){
    const low=quantize(resample(x,inRate,outRate,{cutoff:antiAlias===false?1:0.5}),bits);
    const lowPre=resample(x,inRate,outRate,{cutoff:1});
    let rebuilt;
    if(outRate===inRate){
      rebuilt=low.slice();
    }else if(outRate===BASE){
      rebuilt=fit(low,x.length);
    }else{
      rebuilt=resample(low,outRate,BASE,{cutoff:0.5});
      rebuilt=fit(rebuilt,x.length);
    }
    if(outRate<inRate){
      rebuilt=fftLowpass(rebuilt,BASE,outRate/2);
      let ea=0,eb=0;
      for(let i=0;i<low.length;i++)ea+=low[i]*low[i];
      for(let i=0;i<rebuilt.length;i++)eb+=rebuilt[i]*rebuilt[i];
      ea/=Math.max(1,low.length);eb/=Math.max(1,rebuilt.length);
      if(eb>1e-12){const g=Math.sqrt(ea/eb);for(let i=0;i<rebuilt.length;i++)rebuilt[i]=clamp(rebuilt[i]*g)}
    }
    const err=new Float32Array(low.length);
    for(let i=0;i<err.length;i++)err[i]=(lowPre[i]||0)-(low[i]||0);
    return {R:outRate,B:bits,low,lowPre,recon:rebuilt,err};
  }

  function tone(rate,seconds,freq,amp){
    const n=Math.floor(rate*seconds),y=new Float32Array(n);
    for(let i=0;i<n;i++)y[i]=amp*Math.sin(2*Math.PI*freq*i/rate);
    return y;
  }

  function sweep(rate,seconds,f0,f1,amp){
    const n=Math.floor(rate*seconds),y=new Float32Array(n);
    const k=Math.log(f1/f0)/seconds;
    for(let i=0;i<n;i++){
      const t=i/rate;
      y[i]=amp*Math.sin(2*Math.PI*f0*(Math.exp(k*t)-1)/k);
    }
    return y;
  }

  function energy(x){
    let e=0;for(let i=0;i<x.length;i++)e+=x[i]*x[i];return e;
  }

  function snr(ref,got){
    let signal=0,error=0,n=Math.min(ref.length,got.length);
    for(let i=0;i<n;i++){signal+=ref[i]*ref[i];const d=ref[i]-got[i];error+=d*d}
    return 10*Math.log10((signal+1e-30)/(error+1e-30));
  }

  function peakHz(x,rate){
    if(!x || x.length<32)return 0;
    let cr=0,ci=0,best=-Infinity,bestF=0;
    const step=Math.max(1,Math.round(rate/x.length));
    for(let f=20;f<=Math.min(rate/2,20000);f+=step){
      cr=0;ci=0;const w=-2*Math.PI*f/rate;
      for(let i=0;i<x.length;i++){cr+=x[i]*Math.cos(w*i);ci+=x[i]*Math.sin(w*i)}
      const p=cr*cr+ci*ci;if(p>best){best=p;bestF=f}
    }
    if(bestF>step){
      let refined=bestF;
      for(let f=bestF-step+1;f<bestF+step;f+=.5){
        cr=0;ci=0;const w=-2*Math.PI*f/rate;
        for(let i=0;i<x.length;i++){cr+=x[i]*Math.cos(w*i);ci+=x[i]*Math.sin(w*i)}
        const p=cr*cr+ci*ci;if(p>best){best=p;refined=f}
      }
      return refined;
    }
    return 0;
  }

  function spectrum(x,rate,N){
    N=N||2048;
    if(!x || x.length<8)return {p:new Float32Array(N/2+1),binHz:rate/N,N};
    const m=Math.min(N,x.length),n0=Math.floor((x.length-m)/2),p=new Float32Array(m/2+1);
    for(let k=0;k<=m/2;k++){
      let re=0,im=0;
      for(let i=0;i<m;i++){const v=x[n0+i]*(0.5-0.5*Math.cos(2*Math.PI*i/(m-1)));const a=-2*Math.PI*k*i/m;re+=v*Math.cos(a);im+=v*Math.sin(a)}
      p[k]=re*re+im*im;
    }
    return {p,binHz:rate/m,N:m};
  }

  function encodeWav(x,rate,bits){
    const channels=1,block=channels*(bits===8?1:2);
    const dataSize=x.length*block,buf=new ArrayBuffer(44+dataSize),v=new DataView(buf);
    function ascii(o,s){for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))}
    ascii(0,'RIFF');v.setUint32(4,36+dataSize,true);ascii(8,'WAVE');ascii(12,'fmt ');
    v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,channels,true);v.setUint32(24,rate,true);
    v.setUint32(28,rate*block,true);v.setUint16(32,block,true);v.setUint16(34,bits,true);
    ascii(36,'data');v.setUint32(40,dataSize,true);
    for(let i=0;i<x.length;i++){
      const q=clamp(x[i]);
      if(bits===8)v.setUint8(44+i,Math.round((q+1)*127.5));
      else v.setInt16(44+i*2,Math.round(q*32767),true);
    }
    return new Uint8Array(buf);
  }

  function decodeWav(buf){
    const b=buf instanceof ArrayBuffer?buf:buf.buffer||buf,bv=new DataView(b),ascii=(o,n)=>Array.from({length:n},(_,i)=>String.fromCharCode(bv.getUint8(o+i))).join('');
    if(ascii(0,4)!=='RIFF'||ascii(8,4)!=='WAVE')throw new Error('Arquivo não é WAV');
    let o=12,fmt=null,dataOffset=0,dataSize=0;
    while(o+8<=bv.byteLength){
      const id=ascii(o,4),size=bv.getUint32(o+4,true);
      if(id==='fmt ')fmt={format:bv.getUint16(o+8,true),channels:bv.getUint16(o+10,true),rate:bv.getUint32(o+12,true),bits:bv.getUint16(o+22,true)};
      if(id==='data'){dataOffset=o+8;dataSize=size;break}
      o+=8+size;
    }
    if(!fmt||!dataSize)throw new Error('WAV sem blocos fmt/data');
    if(fmt.format!==1)throw new Error('WAV comprimido não é suportado');
    const bytesPerSample=fmt.bits/8,block=fmt.channels*bytesPerSample,frames=Math.floor(dataSize/block),x=new Float32Array(frames);
    function readSample(offset){
      if(fmt.bits===8)return (bv.getUint8(offset)-128)/128;
      if(fmt.bits===16)return bv.getInt16(offset,true)/32768;
      if(fmt.bits===24){const u=bv.getUint8(offset)|(bv.getUint8(offset+1)<<8)|(bv.getUint8(offset+2)<<16);return (u&0x800000?u-0x1000000:u)/8388608}
      if(fmt.bits===32)return bv.getInt32(offset,true)/2147483648;
      throw new Error('Profundidade WAV não suportada (' + fmt.bits + ' bits)');
    }
    for(let i=0;i<frames;i++){
      const p=dataOffset+i*block;
      let s=readSample(p);
      if(fmt.channels>1){
        for(let c=1;c<fmt.channels;c++)s+=readSample(p+c*bytesPerSample);
        s/=fmt.channels;
      }
      x[i]=clamp(s);
    }
    return {x,rate:fmt.rate,bits:fmt.bits,channels:fmt.channels,frames,duration:frames/fmt.rate,peak:(()=>{let q=0;for(let i=0;i<x.length;i++)q=Math.max(q,Math.abs(x[i]));return q})(),distinct:distinct(x)};
  }

  const api={BASE,tone,sweep,resample,fit,quantize,distinct,process,energy,snr,peakHz,spectrum,encodeWav,decodeWav,fftLowpass};
  if(typeof window!=='undefined')window.AudioProc=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
