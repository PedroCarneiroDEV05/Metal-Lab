window.PgDemonstracao = (function () {
  const PIANO_IMG = 'assets/coisas/piano.jpeg';
  const BATERIA_IMG = 'assets/coisas/bateria.jpeg';
  const BATERIA_VID = 'assets/coisas/bateria video.mp4';
  const BATERIA_VID_ENC = 'assets/coisas/bateria%20video.mp4';
  const BATERIA_AUD = 'assets/coisas/bateria audio video.mp3';
  const BATERIA_AUD_ENC = 'assets/coisas/bateria%20audio%20video.mp3';

  function mount(el) {
    el.innerHTML = `<p class="lead">Demonstrações práticas e registros dos instrumentos em ambiente real de execução, conectando os conceitos de áudio, ritmo e MIDI à prática instrumental.</p>
  <div class="panel"><h2>1. Prática Instrumental — Teclado / Piano</h2>
  <p>Registro do integrante ao teclado/piano, relacionando a afinação, notas musicais e intervalos estudados nos módulos de onda sonora e MIDI à execução das teclas.</p>
  <div class="imgwrap"><img src="${PIANO_IMG}" alt="Integrante do grupo tocando piano" loading="lazy"></div></div>
  <div class="panel"><h2>2. Prática Instrumental — Bateria Acústica</h2>
  <p>Registro do integrante tocando bateria acústica, ilustrando a disposição física e dinâmica das peças percussivas (bumbo, caixa, chimbais e pratos) que fundamentam o módulo Bateria.</p>
  <div class="imgwrap"><img src="${BATERIA_IMG}" alt="Integrante do grupo tocando bateria" loading="lazy"></div></div>
  <div class="panel"><h2>3. Demonstração em Vídeo — Execução Rítmica na Bateria</h2>
  <p>Registro audiovisual com áudio original captado diretamente no ambiente, apresentando a execução rítmica e a dinâmica percussiva.</p>
  <div class="vidwrap">
    <video controls preload="metadata" playsinline>
      <source src="${BATERIA_VID}" type="video/mp4">
      <source src="${BATERIA_VID_ENC}" type="video/mp4">
      Seu navegador não suporta a reprodução deste vídeo.
    </video>
  </div>
  <div style="margin-top:1.2rem">
    <h3>Áudio original da gravação</h3>
    <p>Gravação de áudio original captada durante a execução na bateria acústica, disponível para reprodução individual com controle de volume e navegação pela linha do tempo.</p>
    <audio controls preload="metadata" style="width:100%;margin-top:.4rem">
      <source src="${BATERIA_AUD}" type="audio/mpeg">
      <source src="${BATERIA_AUD_ENC}" type="audio/mpeg">
      Seu navegador não suporta o elemento de áudio.
    </audio>
  </div>
  </div>`;

    const vid = el.querySelector('video');
    const aud = el.querySelector('audio');
    return () => {
      if (vid) vid.pause();
      if (aud) aud.pause();
    };
  }

  return { mount };
})();
