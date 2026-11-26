(function () {
  const view = document.getElementById("view");
  const byId = (id) => MODULES.find((m) => m.id === id);
  let cleanup = null;
  const WALL = [
    {
      h: "#/cartaz",
      n: "Cartaz",
      s: "História do metal",
      i: '<rect x="14" y="3" width="32" height="38" rx="2"/><path d="M33 9l-9 13h8l-4 13 12-17h-8z"/>',
    },
    {
      h: "#/estante",
      n: "Estante",
      s: "Material de apoio",
      i: '<path d="M5 40h50M9 40V12h9v28M21 40V5h9v35M33 40V14h8v26M44 40l5-26 8 2-5 24"/>',
    },
    {
      h: "#/glossario",
      n: "Glossário",
      s: "Termos de A a Z",
      i: '<rect x="8" y="5" width="44" height="34" rx="2"/><path d="M30 5v34M14 27l4-14 4 14M15.5 22h5M36 13h8l-8 14h8"/>',
    },
  ];
  function stage() {
    view.innerHTML =
      '<section class="stage" aria-label="Palco do Metal Lab">' +
      MODULES.map(
        (m) =>
          `<button class="wallitem inst" data-id="${m.id}"><svg viewBox="0 0 150 110" aria-hidden="true">${m.icon}</svg><b>${m.name}</b><small>${m.topic}${m.status === "ready" ? "" : " (em breve)"}</small></button>`,
      ).join("") +
      '<div class="wall">' +
      WALL.map(
        (w) =>
          `<a class="wallitem" href="${w.h}"><svg viewBox="0 0 60 44" aria-hidden="true">${w.i}</svg><b>${w.n}</b><small>${w.s}</small></a>`,
      ).join("") +
      "</div></section>" +
      '<nav class="rail" aria-label="Seções extras"><a href="#/cartaz">Cartaz: história do metal</a><a href="#/estante">Estante de apoio</a><a href="#/glossario">Glossário</a><a href="#/demonstracao">Demonstração musical</a><a href="#/quiz" id="quizlink">Quiz geral</a></nav>';
    view
      .querySelectorAll(".inst")
      .forEach(
        (b) => (b.onclick = () => (location.hash = "#/m/" + b.dataset.id)),
      );
  }
  function more(m) {
    const ts = GLOSSARIO.filter((t) => t.m.includes(m.id)).sort((a, b) =>
      MLU.coll.compare(a.t, b.t),
    );
    const sh = ESTANTE.filter((s) => s.m.includes(m.id));
    return (
      `<aside class="panel more" aria-label="Saiba mais sobre ${MLU.esc(m.name)}"><h2>Saiba mais</h2>` +
      (sh.length
        ? `<p>Material de apoio na <a href="#/estante">estante</a>:</p><p class="chips">${sh.map((s) => `<a class="chip" href="#/estante/${s.id}">${MLU.esc(s.t)}</a>`).join("")}</p>`
        : "") +
      (ts.length
        ? `<p>Termos deste módulo no <a href="#/glossario">glossário</a>:</p><p class="chips">${ts.map((t) => `<a class="chip" href="#/glossario/${t.id}">${MLU.esc(t.t)}</a>`).join("")}</p>`
        : "") +
      "</aside>"
    );
  }
  function shell(title, fn, extra) {
    view.innerHTML = `<article class="mod"><h1>${title}</h1><div id="body"></div>${extra || ""}<button class="btn" id="back">Voltar ao palco</button></article>`;
    cleanup = fn(document.getElementById("body"));
    document.getElementById("back").onclick = () => (location.hash = "#/");
  }
  function module(m) {
    if (m.status !== "ready") {
      shell(
        `${m.name}: ${m.topic}`,
        (el) => {
          el.innerHTML =
            '<div class="panel pending"><p>Este módulo entra nas próximas etapas. Enquanto isso, veja o material de apoio e os termos abaixo, ou volte ao palco e escolha outro instrumento.</p></div>';
        },
        more(m),
      );
    } else
      shell(`${m.name}: ${m.topic}`, (el) => window[m.impl].mount(el), more(m));
  }
  function route() {
    if (cleanup) {
      cleanup();
      cleanup = null;
    }
    const h = location.hash;
    let m;
    window.scrollTo(0, 0);
    view.focus({ preventScroll: true });
    if (h === "#/quiz") shell("Quiz geral", (el) => window.Quiz.mount(el));
    else if (h === "#/demonstracao")
      shell("Demonstração musical", (el) => window.PgDemonstracao.mount(el));
    else if (h === "#/cartaz")
      shell("Cartaz: história do metal", (el) => window.PgCartaz.mount(el));
    else if ((m = h.match(/^#\/estante(?:\/([\w-]+))?$/)))
      shell("Estante: material de apoio", (el) =>
        window.PgEstante.mount(el, m[1]),
      );
    else if ((m = h.match(/^#\/glossario(?:\/([\w-]+))?$/)))
      shell("Glossário", (el) => window.PgGlossario.mount(el, m[1]));
    else {
      m = h.match(/^#\/m\/(\w+)/);
      const mod = m && byId(m[1]);
      mod ? module(mod) : stage();
    }
  }
  document.getElementById("home").onclick = () => (location.hash = "#/");
  window.addEventListener("hashchange", route);
  route();
})();
