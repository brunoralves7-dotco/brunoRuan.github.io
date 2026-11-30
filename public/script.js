
(function mar(){
  const canvas = document.getElementById('universe');
  const ctx = canvas.getContext('2d');
  let W, H, DPR;

  function resize(){
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR,0,0,DPR,0,0);
  }
  resize();
  window.addEventListener('resize', resize);

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // nuvens: posição, tamanho e velocidade aleatórios
  const clouds = [];
  const CLOUD_COUNT = 7;
  for(let i=0;i<CLOUD_COUNT;i++){
    clouds.push({
      x: Math.random()*W,
      y: H*0.06 + Math.random()*H*0.5,
      s: 0.7 + Math.random()*0.9,
      v: 0.12 + Math.random()*0.22,
      a: 0.55 + Math.random()*0.3
    });
  }

  // três camadas de ondas (de trás para frente)
  const waves = [
    { amp:12, len:0.0085, speed: 0.9,  base:96, color:'rgba(40,130,190,0.55)' },
    { amp:15, len:0.0065, speed:-0.7,  base:68, color:'rgba(22,96,155,0.75)'  },
    { amp:10, len:0.0120, speed: 1.2,  base:38, color:'#0c3b66' }
  ];

  // velocidade de rolagem (suavizada) para acelerar as ondas
  let lastScroll = window.scrollY, boost = 0;
  window.addEventListener('scroll', ()=>{
    const d = Math.abs(window.scrollY - lastScroll);
    lastScroll = window.scrollY;
    boost = Math.min(boost + d * 0.02, 3);
  }, { passive:true });

  let t = 0;
  let rafId;

 
  const nuvemSprite = (function(){
    const R = 34, w = R*7, h = R*3;
    const sp = document.createElement('canvas');
    sp.width = w; sp.height = h;
    const c2 = sp.getContext('2d');
    c2.fillStyle = '#ffffff';
    [[0,0,1.2],[1.3,-0.35,1.0],[-1.3,0.1,0.9],[2.4,0.2,0.75],[-2.2,0.35,0.65]].forEach(([dx,dy,r])=>{
      c2.beginPath();
      c2.arc(w/2 + dx*R, h/2 + dy*R, r*R, 0, Math.PI*2);
      c2.fill();
    });
    c2.fillRect(w/2 - 2.2*R, h/2 + 0.1*R, 4.6*R, 0.9*R); // base achatada
    return sp;
  })();

  function desenharNuvem(c){
    const k = c.s;
    const w = nuvemSprite.width * k, h = nuvemSprite.height * k;
    ctx.globalAlpha = c.a;
    ctx.drawImage(nuvemSprite, c.x - w/2, c.y - h/2, w, h);
    ctx.globalAlpha = 1;
  }

  function desenharOnda(w, fase){
    const topo = H - w.base;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for(let x = 0; x <= W + 8; x += 8){
      const y = topo
        + Math.sin(x * w.len + fase * w.speed) * w.amp
        + Math.sin(x * w.len * 2.3 + fase * w.speed * 1.6) * (w.amp * 0.35);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fillStyle = w.color;
    ctx.fill();
  }

  function draw(){
    t += 1;
    boost *= 0.94;
    ctx.clearRect(0,0,W,H);

    // nuvens
    for(const c of clouds){
      if(!reduceMotion){
        c.x += c.v;
        if(c.x - c.s*100 > W) c.x = -c.s*110;
      }
      desenharNuvem(c);
    }

    // ondas
    const fase = reduceMotion ? 0 : t * 0.025 + boost * 0.6;
    for(const w of waves) desenharOnda(w, fase);

    rafId = requestAnimationFrame(draw);
  }

  draw();

  // pausa a animação quando a aba não está visível, economizando CPU/bateria
  document.addEventListener('visibilitychange', ()=>{
    if(document.hidden){
      cancelAnimationFrame(rafId);
    } else {
      rafId = requestAnimationFrame(draw);
    }
  });
})();

/* ---------- 2) ANIMAÇÕES DE SCROLL (Fade-in + Slide-up) ---------- */
function iniciarScrollReveal(){
  const items = document.querySelectorAll('.reveal');

  // pequeno atraso escalonado para elementos dentro da mesma seção (cards, timeline)
  const groups = ['.cards-materias', '.cards-projetos', '.timeline'];
  groups.forEach(sel=>{
    const group = document.querySelector(sel);
    if(!group) return;
    const children = group.querySelectorAll(':scope > .reveal, :scope .card.reveal, :scope .container.reveal');
    children.forEach((el, i)=>{
      el.style.setProperty('--delay', `${i * 0.12}s`);
    });
  });

  const observer = new IntersectionObserver((entries)=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        entry.target.classList.add('visible');
        observer.unobserve(entry.target); // anima uma única vez
      }
    });
  }, {
    threshold: 0.15,
    rootMargin: '0px 0px -60px 0px'
  });

  items.forEach(el => observer.observe(el));
}

/* ---------- 3) SCROLL-SPY DO MENU ---------- */
(function scrollSpy(){
  const sections = ['home','materias','projetos','reflexao'].map(id => document.getElementById(id));
  const links = document.querySelectorAll('.nav-link');

  const spyObserver = new IntersectionObserver((entries)=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        const id = entry.target.id;
        links.forEach(link=>{
          link.classList.toggle('active', link.dataset.section === id);
        });
      }
    });
  }, { threshold: 0.4 });

  sections.forEach(sec => { if(sec) spyObserver.observe(sec); });
})();


function iniciarModais(){
  const openers = document.querySelectorAll('[data-modal]');
  const modalsList = document.querySelectorAll('.modal');
  if(!openers.length || !modalsList.length) return;

  let lastFocused = null;

  function openModal(modal){
    lastFocused = document.activeElement;
    modal.classList.add('is-open');
    document.body.classList.add('modal-open');
    const closeBtn = modal.querySelector('.modal-close');
    if(closeBtn) closeBtn.focus();
    document.addEventListener('keydown', onKeydown);
  }

  function closeModal(modal){
    modal.classList.remove('is-open');
    document.body.classList.remove('modal-open');
    document.removeEventListener('keydown', onKeydown);
    if(lastFocused && typeof lastFocused.focus === 'function'){
      lastFocused.focus();
    }
  }

  function onKeydown(e){
    if(e.key === 'Escape'){
      const open = document.querySelector('.modal.is-open');
      if(open) closeModal(open);
    }
  }

  openers.forEach(opener=>{
    opener.addEventListener('click', ()=>{
      const id = opener.getAttribute('data-modal');
      const modal = document.getElementById(id);
      if(modal) openModal(modal);
    });
  });

  modalsList.forEach(modal=>{
    modal.querySelectorAll('[data-close]').forEach(el=>{
      el.addEventListener('click', ()=> closeModal(modal));
    });
  });
}


function iniciarFiltroBimestre(){
  const buttons = document.querySelectorAll('.bimestre-btn');
  if(!buttons.length) return;

  const panels = document.querySelectorAll('.bimestre-panel');
  const labels = document.querySelectorAll('.js-bim-label');
  const cardsWrap = document.querySelector('.cards-materias');
  const LS_BIM = 'portfolio_bimestre_ativo';

  function apply(bim, animate){
    buttons.forEach(btn=>{
      const active = btn.dataset.bimestre === bim;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    panels.forEach(panel=>{
      panel.hidden = panel.dataset.bimestre !== bim;
    });

    labels.forEach(el=>{ el.textContent = bim + 'º'; });

    if(animate && cardsWrap){
      cardsWrap.classList.remove('is-switching');
      void cardsWrap.offsetWidth; // reinicia a animação
      cardsWrap.classList.add('is-switching');
    }
  }

  buttons.forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const bim = btn.dataset.bimestre;
      apply(bim, true);
      try{ localStorage.setItem(LS_BIM, bim); }catch(e){}
    });
  });

  let saved = '1';
  try{ saved = localStorage.getItem(LS_BIM) || '1'; }catch(e){}
  if(!['1','2','3','4'].includes(saved)) saved = '1';
  apply(saved, false);
}




// Endereço da API: lido da <meta name="api-base"> do index.html
const metaApi = document.querySelector('meta[name="api-base"]');
const API = ((metaApi && metaApi.content) || '').replace(/\/+$/, '') + '/api';

// Faz um GET na API e devolve o JSON (lança erro se o servidor responder erro)
async function buscarNaApi(caminho){
  const resposta = await fetch(API + caminho);
  if(!resposta.ok) throw new Error('A API respondeu ' + resposta.status + ' em ' + caminho);
  return resposta.json();
}

/* --- pequenos ajudantes para criar elementos HTML --- */

// criarEl('p', 'classe-css', 'texto')  →  <p class="classe-css">texto</p>
function criarEl(tag, classe, texto){
  const el = document.createElement(tag);
  if(classe) el.className = classe;
  if(texto !== undefined && texto !== null) el.textContent = texto;
  return el;
}

// criarIcone('fa-solid fa-leaf')  →  <i class="fa-solid fa-leaf"></i>
function criarIcone(classes){
  const i = document.createElement('i');
  i.className = classes;
  return i;
}

/* --- estrutura base de um modal (pop-up) --- */
function criarModal({ id, icone, eyebrow, titulo, subtitulo, corpo }){
  const modal = criarEl('div', 'modal');
  modal.id = id;

  const overlay = criarEl('div', 'modal-overlay');
  overlay.setAttribute('data-close', '');

  const caixa = criarEl('div', 'modal-box');
  caixa.setAttribute('role', 'dialog');
  caixa.setAttribute('aria-modal', 'true');
  caixa.setAttribute('aria-labelledby', id + '-title');

  const fechar = criarEl('button', 'modal-close');
  fechar.type = 'button';
  fechar.setAttribute('data-close', '');
  fechar.setAttribute('aria-label', 'Fechar');
  fechar.appendChild(criarIcone('fa-solid fa-xmark'));

  const iconeBox = criarEl('div', 'modal-icon');
  iconeBox.appendChild(criarIcone(icone));

  const eyebrowEl = criarEl('p', 'modal-eyebrow');
  eyebrowEl.append(...eyebrow);

  const tituloEl = criarEl('h2', null, titulo);
  tituloEl.id = id + '-title';

  const subEl = criarEl('p', 'modal-sub');
  subEl.append(...subtitulo);

  const textos = criarEl('div');
  textos.append(eyebrowEl, tituloEl, subEl);

  const cabecalho = criarEl('div', 'modal-header');
  cabecalho.append(iconeBox, textos);

  const corpoEl = criarEl('div', 'modal-body');
  corpoEl.append(...corpo);

  caixa.append(fechar, cabecalho, corpoEl);
  modal.append(overlay, caixa);
  return modal;
}

/* --- MATÉRIAS --- */

function criarCardMateria(m){
  const card = criarEl('button', 'card ' + m.classe + ' reveal');
  card.type = 'button';
  card.setAttribute('data-modal', 'modal-materia-' + m.id);
  card.setAttribute('aria-haspopup', 'dialog');

  const icone = criarEl('div', 'icone');
  icone.appendChild(criarIcone(m.icone));

  const professores = criarEl('p');
  professores.append(criarIcone('fa-regular fa-user'), ' ' + m.professores);

  // o número do bimestre (js-bim-label) é atualizado pelo filtro (seção 6)
  const dica = criarEl('span', 'card-hint');
  dica.append('Ver ', criarEl('span', 'js-bim-label', '1º'), ' bimestre ', criarIcone('fa-solid fa-arrow-right'));

  card.append(icone, criarEl('h2', null, m.nome), document.createElement('hr'), professores, dica);
  return card;
}

// Um painel por bimestre; o filtro (seção 6) mostra só o escolhido
function criarPainelBimestre(bim, secoes){
  const painel = criarEl('div', 'bimestre-panel');
  painel.setAttribute('data-bimestre', bim);
  painel.hidden = true;

  if(!secoes || !secoes.length){
    painel.appendChild(criarEl('p', 'modal-answer', 'Ainda não há conteúdo para este bimestre.'));
    return painel;
  }

  secoes.forEach(sec => {
    const secao = criarEl('section', 'modal-section');
    const titulo = criarEl('h3');
    titulo.append(criarEl('span', 'tag', bim + 'º Bimestre'), sec.titulo);
    secao.appendChild(titulo);

    // Com uma única pergunta ela fica direto na seção; com várias, cada uma ganha seu bloco ".qa"
    const unica = sec.perguntas.length === 1;
    sec.perguntas.forEach(qa => {
      const bloco = unica ? secao : secao.appendChild(criarEl('div', 'qa'));
      bloco.append(criarEl('p', 'modal-question', qa.pergunta), criarEl('p', 'modal-answer', qa.resposta));
    });

    painel.appendChild(secao);
  });
  return painel;
}

function criarModalMateria(m){
  const paineis = ['1', '2', '3', '4'].map(bim => criarPainelBimestre(bim, (m.bimestres || {})[bim]));
  return criarModal({
    id: 'modal-materia-' + m.id,
    icone: m.icone,
    eyebrow: ['Matéria · ', criarEl('span', 'js-bim-label', '1º'), ' bimestre'],
    titulo: m.nome,
    subtitulo: [criarIcone('fa-regular fa-user'), ' ' + m.professores],
    corpo: paineis
  });
}

function renderizarMaterias(materias, alvo){
  alvo.replaceChildren(...materias.map(criarCardMateria));
  document.getElementById('modais').append(...materias.map(criarModalMateria));
}

/* --- PROJETOS --- */

function criarCardProjeto(p){
  const card = criarEl('div', 'card ' + p.classe + ' reveal');

  const icone = criarEl('div', 'icone');
  icone.appendChild(criarIcone(p.icone));

  const botao = criarEl('button', 'botao', 'Meu papel');
  botao.type = 'button';
  botao.setAttribute('data-modal', 'modal-projeto-' + p.id);
  botao.setAttribute('aria-haspopup', 'dialog');

  card.append(icone, criarEl('h2', null, p.nome), document.createElement('hr'), criarEl('p', null, p.descricao), botao);
  return card;
}

function criarModalProjeto(p){
  // Seção "Minha Atuação"
  const atuacao = criarEl('section', 'modal-section');
  atuacao.append(
    criarEl('h3', null, 'Minha Atuação'),
    criarEl('p', 'modal-question', p.pergunta || 'Descreva atividades práticas, trabalhos e pesquisas realizadas.'),
    criarEl('p', 'modal-answer', p.atuacao)
  );

  // Seção "Evidências Visuais": imagem real (se houver) ou quadro vazio
  const grade = criarEl('div', 'evidence-grid');
  (p.evidencias || []).forEach(ev => {
    const figura = criarEl('figure', 'evidence-item');
    if(ev.imagem){
      const img = document.createElement('img');
      img.src = ev.imagem;
      img.alt = ev.legenda;
      img.loading = 'lazy';
      figura.appendChild(img);
    } else {
      const vazio = criarEl('div', 'evidence-placeholder');
      vazio.appendChild(criarIcone('fa-regular fa-image'));
      figura.appendChild(vazio);
    }
    figura.appendChild(criarEl('figcaption', null, ev.legenda));
    grade.appendChild(figura);
  });

  const evidencias = criarEl('section', 'modal-section');
  evidencias.append(
    criarEl('h3', null, 'Evidências Visuais'),
    criarEl('p', 'modal-question', 'Insira materiais e imagens produzidos, com uma breve descrição de cada um.'),
    grade
  );

  return criarModal({
    id: 'modal-projeto-' + p.id,
    icone: p.icone,
    eyebrow: ['Projeto'],
    titulo: p.nome,
    subtitulo: ['Meu papel no projeto'],
    corpo: [atuacao, evidencias]
  });
}

function renderizarProjetos(projetos, alvo){
  alvo.replaceChildren(...projetos.map(criarCardProjeto));
  document.getElementById('modais').append(...projetos.map(criarModalProjeto));
}

/* --- REFLEXÕES (linha do tempo) --- */

function renderizarReflexoes(reflexoes, alvo){
  alvo.replaceChildren(...reflexoes.map((r, i) => {
    // alterna esquerda/direita na linha do tempo
    const container = criarEl('div', 'container ' + (i % 2 === 0 ? 'left' : 'right') + ' reveal');
    const conteudo = criarEl('div', 'content');
    const lista = criarEl('ul');

    r.itens.forEach(item => {
      const li = criarEl('li');
      if(item.rotulo){
        li.appendChild(criarEl('b', null, item.rotulo + ':'));
        li.append(' ');
      }
      li.append(item.texto);
      lista.appendChild(li);
    });

    conteudo.append(criarEl('h2', null, r.titulo), lista);
    container.appendChild(conteudo);
    return container;
  }));
}

/* --- junta tudo: busca os 3 recursos ao mesmo tempo --- */

// Mostra o resultado de UMA requisição na sua área da página.
// Se falhar (servidor desligado, por exemplo), mostra um aviso só naquela área.
function mostrarResultado(resultado, idDaLista, rotulo, renderizar){
  const alvo = document.getElementById(idDaLista);
  if(!alvo) return;

  if(resultado.status === 'rejected'){
    console.error(resultado.reason);
    alvo.replaceChildren(criarEl('p', 'estado-api erro',
      'Não foi possível carregar ' + rotulo + '. Verifique se o servidor está no ar e recarregue a página.'));
    return;
  }

  if(!resultado.value.length){
    alvo.replaceChildren(criarEl('p', 'estado-api', 'Nenhum conteúdo cadastrado ainda.'));
    return;
  }

  try{
    renderizar(resultado.value, alvo);
  } catch(erro){
    console.error(erro);
    alvo.replaceChildren(criarEl('p', 'estado-api erro', 'Erro ao exibir ' + rotulo + '.'));
  }
}

async function carregarConteudo(){
  // allSettled: se uma requisição falhar, as outras continuam funcionando
  const [materias, projetos, reflexoes] = await Promise.allSettled([
    buscarNaApi('/materias'),
    buscarNaApi('/projetos'),
    buscarNaApi('/reflexoes')
  ]);

  mostrarResultado(materias,  'lista-materias',  'as matérias',  renderizarMaterias);
  mostrarResultado(projetos,  'lista-projetos',  'os projetos',  renderizarProjetos);
  mostrarResultado(reflexoes, 'lista-reflexoes', 'as reflexões', renderizarReflexoes);
}


(async function iniciar(){
  try{
    await carregarConteudo();
  } finally {
    iniciarScrollReveal();
    iniciarModais();
    iniciarFiltroBimestre();
  }
})();
