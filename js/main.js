const $ = (seletor, raiz = document) => raiz.querySelector(seletor);
const $$ = (seletor, raiz = document) => [...raiz.querySelectorAll(seletor)];

const reduzMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---- Tema ---- */
function alternarTema() {
  const raiz = document.documentElement;
  const tema = raiz.classList.contains("dark") ? "light" : "dark";
  raiz.classList.remove("dark", "light");
  raiz.classList.add(tema);
  try {
    localStorage.setItem("theme", tema);
  } catch (e) {}
}

$("#theme-toggle").addEventListener("click", alternarTema);

/* ---- Menu mobile ---- */
const menuBtn = $("#menu-toggle");
const navLinks = $("#nav-links");

function alternarMenu(aberto) {
  navLinks.classList.toggle("is-open", aberto);
  menuBtn.setAttribute("aria-expanded", String(aberto));
  menuBtn.setAttribute("aria-label", aberto ? "Fechar menu" : "Abrir menu");
}

menuBtn.addEventListener("click", () =>
  alternarMenu(!navLinks.classList.contains("is-open")),
);
navLinks.addEventListener("click", (e) => {
  if (e.target.closest("a")) alternarMenu(false);
});

/* ---- Relógio de Recife ---- */
const relogio = $("#clock");
const formatoHora = new Intl.DateTimeFormat("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Recife",
});

function atualizarRelogio() {
  relogio.textContent = formatoHora.format(new Date());
}

atualizarRelogio();
setInterval(atualizarRelogio, 15000);

$("#year").textContent = new Date().getFullYear();

/* ---- Tempo de experiência: conta sozinho desde o início na MV (04/08/2025) ----
   Conta só meses completos: um mês fecha a cada dia 4 (dia do início). */
const INICIO_XP = new Date(2025, 7, 4);

function atualizarExperiencia() {
  const hoje = new Date();
  const total =
    (hoje.getFullYear() - INICIO_XP.getFullYear()) * 12 +
    (hoje.getMonth() - INICIO_XP.getMonth()) -
    (hoje.getDate() < INICIO_XP.getDate() ? 1 : 0);
  const anos = Math.floor(total / 12);
  const meses = total % 12;
  const nomeAno = anos === 1 ? "ano" : "anos";
  const nomeMes = meses === 1 ? "mês" : "meses";

  const partes = [];
  if (anos) partes.push(`${anos} ${nomeAno}`);
  if (meses || !anos) partes.push(`${meses} ${nomeMes}`);
  $("#xp-texto").textContent = partes.join(" e ");

  const destaque = $("#xp-tempo");
  destaque.replaceChildren();
  partes.forEach((parte) => {
    const [numero, nome] = parte.split(" ");
    const legenda = document.createElement("small");
    legenda.textContent = nome;
    destaque.append(`${numero} `, legenda, " ");
  });
}

atualizarExperiencia();

/* ---- Marquee: repete o grupo para a faixa não abrir buraco ---- */
$$("[data-marquee] .marquee-track").forEach((faixa) => {
  if (reduzMovimento) return;
  const grupo = $(".marquee-group", faixa);
  grupo.parentElement.append(
    ...[1, 2, 3].map(() => {
      const copia = grupo.cloneNode(true);
      copia.setAttribute("aria-hidden", "true");
      return copia;
    }),
  );
  faixa.classList.add("is-ready");
});

/* ---- Revelação ao rolar ---- */
const observadorReveal = new IntersectionObserver(
  (entradas) => {
    entradas.forEach((entrada) => {
      if (!entrada.isIntersecting) return;
      entrada.target.classList.add("is-visible");
      observadorReveal.unobserve(entrada.target);
    });
  },
  { threshold: 0.15 },
);
$$(".reveal").forEach((el) => observadorReveal.observe(el));

/* ---- Link ativo na navegação ---- */
const linksNav = $$("#nav-links a").filter((a) => !a.classList.contains("nav-contact-mobile"));
const observadorNav = new IntersectionObserver(
  (entradas) => {
    entradas.forEach((entrada) => {
      if (!entrada.isIntersecting) return;
      const alvo = `#${entrada.target.id}`;
      linksNav.forEach((a) =>
        a.classList.toggle("is-current", a.getAttribute("href") === alvo),
      );
    });
  },
  { rootMargin: "-45% 0px -50% 0px" },
);
linksNav.forEach((a) => {
  const secao = $(a.getAttribute("href"));
  if (secao) observadorNav.observe(secao);
});

/* ---- Frase: divide em palavras e acende conforme a rolagem ---- */
const frase = $("#statement");
let palavras = [];

if (!reduzMovimento) {
  [...frase.childNodes].forEach((no) => {
    const destaque = no.nodeType === Node.ELEMENT_NODE;
    const fragmento = document.createDocumentFragment();

    no.textContent.split(/(\s+)/).forEach((pedaco) => {
      if (!pedaco.trim()) {
        if (pedaco) fragmento.append(" ");
        return;
      }
      const palavra = document.createElement("span");
      palavra.className = destaque ? "word grad" : "word";
      palavra.textContent = pedaco;
      fragmento.append(palavra);
    });

    no.replaceWith(fragmento);
  });
  palavras = $$(".word", frase);
}

function atualizarFrase() {
  if (!palavras.length) return;
  const { top, height } = frase.getBoundingClientRect();
  const inicio = innerHeight * 0.85;
  const fim = innerHeight * 0.4;
  const progresso = Math.min(1, Math.max(0, (inicio - top) / (inicio - fim + height)));
  const acesas = progresso * palavras.length;

  palavras.forEach((palavra, i) => {
    palavra.style.opacity = 0.18 + 0.82 * Math.min(1, Math.max(0, acesas - i));
  });
}

/* ---- Projetos: painel fixo que troca conforme a rolagem ---- */
const trilha = $("#work-track");
const estagio = $(".work-stage");
const projetos = $$(".project");
const botoesProjeto = $$(".work-rail button");
let projetoAtivo = 0;

const modoFixo = () => getComputedStyle(estagio).position === "sticky";

function percursoFixo() {
  return trilha.offsetHeight - estagio.offsetHeight;
}

function atualizarProjetos() {
  if (!modoFixo()) return;
  const topoTrilha = trilha.getBoundingClientRect().top;
  const progresso = Math.min(0.999, Math.max(0, (104 - topoTrilha) / percursoFixo()));
  const indice = Math.floor(progresso * projetos.length);

  if (indice === projetoAtivo) return;
  projetoAtivo = indice;
  projetos.forEach((p, i) => p.classList.toggle("is-active", i === indice));
  botoesProjeto.forEach((b, i) => b.classList.toggle("is-active", i === indice));
}

function irParaProjeto(i) {
  if (!modoFixo()) {
    projetos[i].scrollIntoView();
    return;
  }
  const topoTrilha = trilha.getBoundingClientRect().top + scrollY;
  const passo = percursoFixo() / projetos.length;
  scrollTo({ top: topoTrilha - 104 + passo * (i + 0.5) });
}

botoesProjeto.forEach((botao, i) => {
  botao.addEventListener("click", () => irParaProjeto(i));
});

/* ---- Rolagem ---- */
let agendado = false;

function aoRolar() {
  if (agendado) return;
  agendado = true;
  requestAnimationFrame(() => {
    agendado = false;
    atualizarFrase();
    atualizarProjetos();
  });
}

addEventListener("scroll", aoRolar, { passive: true });
addEventListener("resize", aoRolar);
aoRolar();

/* ---- Terminal do retrato ---- */
const comandos = [
  ["whoami", "luiz"],
  ["pwd", "/br/pe/recife"],
  ["ls skills/", "robot selenium ts react"],
  ["cat curso.txt", "ciência da computação"],
];
let comandoAtual = 0;

$("#terminal").addEventListener("click", () => {
  comandoAtual = (comandoAtual + 1) % comandos.length;
  const [comando, saida] = comandos[comandoAtual];
  $("#term-cmd").textContent = comando;
  $("#term-out").textContent = saida;
});

/* ---- Busca (Ctrl+K) ---- */
const paleta = $("#palette");
const campoBusca = $("#palette-input");
const listaBusca = $("#palette-list");
const vazioBusca = $("#palette-empty");

const abrirLink = (url) => () => window.open(url, "_blank", "noopener");
const irPara = (alvo) => () => $(alvo).scrollIntoView();

async function copiarEmail() {
  try {
    await navigator.clipboard.writeText("luizsobraldev@gmail.com");
  } catch (e) {
    location.href = "mailto:luizsobraldev@gmail.com";
  }
}

function baixarCurriculo() {
  $('.contact-list a[download]').click();
}

const itensBusca = [
  { grupo: "Seções", titulo: "Início", acao: irPara("#home"), termos: "home topo" },
  { grupo: "Seções", titulo: "Sobre mim", acao: irPara("#sobre"), termos: "quem sou recife" },
  { grupo: "Seções", titulo: "Experiência", acao: irPara("#experiencia"), detalhe: "MV", termos: "trabalho carreira analista testes qa junior estagio" },
  { grupo: "Seções", titulo: "Projetos", acao: irPara("#projetos") },
  { grupo: "Seções", titulo: "Stack", acao: irPara("#stack"), termos: "tecnologias ferramentas " + $$(".stack li").map((li) => li.textContent).join(" ") },
  { grupo: "Seções", titulo: "Contato", acao: irPara("#contato"), termos: "falar mensagem" },
  ...projetos.map((projeto, i) => ({
    grupo: "Projetos",
    titulo: $("h3", projeto).textContent,
    detalhe: $(".project-kind", projeto).textContent,
    termos: $$(".chips li", projeto).map((li) => li.textContent).join(" ") + " " + $(".project-desc", projeto).textContent,
    acao: () => irParaProjeto(i),
  })),
  { grupo: "Links", titulo: "GitHub", detalhe: "Abre em nova aba", acao: abrirLink("https://github.com/LuizSobraldev") },
  { grupo: "Links", titulo: "LinkedIn", detalhe: "Abre em nova aba", acao: abrirLink("https://www.linkedin.com/in/luiz-sobral-dev/") },
  { grupo: "Links", titulo: "Instagram", detalhe: "Abre em nova aba", acao: abrirLink("https://www.instagram.com/luizsobral_/") },
  { grupo: "Ações", titulo: "Baixar currículo", acao: baixarCurriculo, termos: "cv pdf" },
  { grupo: "Ações", titulo: "Copiar e-mail", detalhe: "luizsobraldev@gmail.com", acao: copiarEmail, termos: "contato email" },
  { grupo: "Ações", titulo: "Alternar tema", detalhe: "Claro ou escuro", acao: alternarTema, termos: "dark light modo preto" },
];

const normalizar = (texto) =>
  texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

itensBusca.forEach((item) => {
  item.busca = normalizar([item.titulo, item.detalhe, item.termos].filter(Boolean).join(" "));
});

let resultados = [];
let resultadoAtivo = 0;

function marcarResultado(indice) {
  resultadoAtivo = indice;
  const opcoes = $$(".palette-item", listaBusca);
  opcoes.forEach((opcao, i) => {
    opcao.classList.toggle("is-active", i === indice);
    opcao.setAttribute("aria-selected", String(i === indice));
  });
  if (!opcoes[indice]) {
    campoBusca.removeAttribute("aria-activedescendant");
    return;
  }
  campoBusca.setAttribute("aria-activedescendant", opcoes[indice].id);
  opcoes[indice].scrollIntoView({ block: "nearest" });
}

function mostrarResultados() {
  const palavras = normalizar(campoBusca.value).split(/\s+/).filter(Boolean);
  resultados = itensBusca.filter((item) => palavras.every((p) => item.busca.includes(p)));

  listaBusca.replaceChildren();
  let grupoAtual = "";

  resultados.forEach((item, i) => {
    if (item.grupo !== grupoAtual) {
      grupoAtual = item.grupo;
      const titulo = document.createElement("div");
      titulo.className = "palette-group";
      titulo.textContent = grupoAtual;
      titulo.setAttribute("role", "presentation");
      listaBusca.append(titulo);
    }
    const opcao = document.createElement("div");
    opcao.className = "palette-item";
    opcao.id = "resultado-" + i;
    opcao.setAttribute("role", "option");
    const nome = document.createElement("span");
    nome.textContent = item.titulo;
    opcao.append(nome);
    if (item.detalhe) {
      const detalhe = document.createElement("span");
      detalhe.textContent = item.detalhe;
      opcao.append(detalhe);
    }
    opcao.addEventListener("click", () => executarResultado(i));
    opcao.addEventListener("mousemove", () => {
      if (resultadoAtivo !== i) marcarResultado(i);
    });
    listaBusca.append(opcao);
  });

  vazioBusca.hidden = resultados.length > 0;
  listaBusca.hidden = resultados.length === 0;
  marcarResultado(0);
}

function abrirPaleta() {
  if (paleta.open) return;
  alternarMenu(false);
  campoBusca.value = "";
  mostrarResultados();
  paleta.showModal();
  campoBusca.focus();
}

function executarResultado(i) {
  const item = resultados[i];
  if (!item) return;
  paleta.close();
  item.acao(item);
}

$("#palette-open").addEventListener("click", abrirPaleta);
campoBusca.addEventListener("input", mostrarResultados);

campoBusca.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    if (!resultados.length) return;
    const passo = e.key === "ArrowDown" ? 1 : -1;
    marcarResultado((resultadoAtivo + passo + resultados.length) % resultados.length);
  }
  if (e.key === "Enter") {
    e.preventDefault();
    executarResultado(resultadoAtivo);
  }
});

paleta.addEventListener("click", (e) => {
  if (e.target === paleta) paleta.close();
});

addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (paleta.open) paleta.close();
    else abrirPaleta();
  }
});
