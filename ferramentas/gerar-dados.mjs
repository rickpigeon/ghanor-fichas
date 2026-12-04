// Gera js/dados/gerado.js a partir dos livros convertidos em Markdown
// (pasta references da skill "ghanor"). O texto das regras é copiado
// literalmente; nada aqui é redigitado à mão.
//
// Uso: node ferramentas/gerar-dados.mjs [pasta-references]

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = process.argv[2] || process.env.GHANOR_REFERENCES;
if (!REF) { console.error('Uso: node ferramentas/gerar-dados.mjs <pasta references> (ou defina GHANOR_REFERENCES)'); process.exit(1); }
const LB = (f) => fs.readFileSync(path.join(REF, 'livro-basico', f), 'utf8').replace(/\r\n/g, '\n');
const SUP = (f) => fs.readFileSync(path.join(REF, 'suplementos', f), 'utf8').replace(/\r\n/g, '\n');

const avisos = [];
const avisar = (m) => avisos.push(m);

// ---------- utilidades ----------
export const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const chave = (s) => semAcento(s).toLowerCase().replace(/[^a-z0-9]/g, '');
export const slug = (s) => semAcento(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const limpar = (s) => s.replace(/\\</g, '<').replace(/\\>/g, '>').replace(/\\\*/g, '*').trim();

/** Divide o markdown em seções por título. Cada seção vai até o próximo título de nível menor ou igual. */
function secoes(md) {
  const linhas = md.split('\n');
  const titulos = [];
  linhas.forEach((l, i) => {
    const m = /^(#{1,6})\s+(.*)$/.exec(l);
    if (m) titulos.push({ nivel: m[1].length, titulo: m[2].trim(), linha: i });
  });
  return titulos.map((t, k) => {
    let fim = linhas.length;
    for (let j = k + 1; j < titulos.length; j++) if (titulos[j].nivel <= t.nivel) { fim = titulos[j].linha; break; }
    let fimDireto = linhas.length;
    if (k + 1 < titulos.length) fimDireto = titulos[k + 1].linha;
    return {
      ...t,
      corpo: linhas.slice(t.linha + 1, fim).join('\n').trim(),
      corpoDireto: linhas.slice(t.linha + 1, fimDireto).join('\n').trim(),
    };
  });
}

/** "Fúria (p. 27)" -> { nome: 'Fúria', pagina: '27' } */
function nomePagina(titulo) {
  const m = /^(.*?)\s*\((?:p\.\s*([\d–-]+)|sem descrição)\)\s*$/.exec(titulo);
  if (!m) return { nome: limpar(titulo), pagina: null };
  return { nome: limpar(m[1]), pagina: m[2] || null };
}

/** Lê um parágrafo do tipo "**Rótulo.** texto" de um corpo. */
function campoNegrito(corpo, rotulos) {
  for (const r of [].concat(rotulos)) {
    const re = new RegExp('^\\*\\*' + r.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\.?\\*\\*\\.?\\s*(.*)$', 'm');
    const m = re.exec(corpo);
    if (m) return limpar(m[1]);
  }
  return null;
}

/** Primeiro parágrafo que não é rótulo nem citação. */
function primeiroParagrafo(corpo) {
  for (const p of corpo.split(/\n\s*\n/)) {
    const t = p.trim();
    if (!t || t.startsWith('**') || t.startsWith('>') || t.startsWith('|') || t.startsWith('-') || t.startsWith('*(')) continue;
    return limpar(t);
  }
  return '';
}

const PRE_REQ = /\*{1,2}Pré-requisitos?:\*{1,2}\s*(.+)$/m;
function separarPreRequisito(texto) {
  const m = PRE_REQ.exec(texto);
  if (!m) return { texto: limpar(texto), preRequisito: null };
  let pr = m[1].trim();
  // tira marcadores de tipo de efeito que vêm depois (ex.: "*Medo.*")
  pr = pr.replace(/\s*\*[A-ZÁÉÍÓÚ][\wÀ-ú ,]*\.\*\s*$/u, '').replace(/\s*\*\(.*\)\*\s*$/, '').trim();
  return { texto: limpar(texto), preRequisito: limpar(pr.replace(/\.$/, '')) };
}

const precoPP = (s) => {
  if (!s) return null;
  const t = s.trim();
  if (t === '—' || t === '') return 0;
  const m = /^([\d.]+(?:,\d+)?)\s*PP/.exec(t);
  if (!m) return null;
  return Number(m[1].replace(/\./g, '').replace(',', '.'));
};
const espacos = (s) => {
  const t = (s || '').trim();
  if (t === '—' || t === '') return 0;
  return Number(t.replace(',', '.'));
};

// ---------- listas de magias ----------
const LISTA_IDS = {
  'bardo': 'bardo', 'druida': 'druida',
  'santa crysnia': 'santa-crysnia', 's. crysnia': 'santa-crysnia', 's crysnia': 'santa-crysnia',
  'santa imuen': 'santa-imuen', 's. imuen': 'santa-imuen',
  'santo otto': 'santo-otto', 's. otto': 'santo-otto', 'são otto': 'santo-otto',
  'são arnaldo': 'sao-arnaldo', 's. arnaldo': 'sao-arnaldo',
  'são theodric': 'sao-theodric', 's. theodric': 'sao-theodric',
  'magia abissal': 'abissal', 'abissal': 'abissal',
  'magia elemental': 'elemental', 'elemental': 'elemental',
  'magia erudita': 'erudita', 'erudita': 'erudita',
  'magia onírica': 'onirica', 'onírica': 'onirica',
  'magia rústica': 'rustica', 'rústica': 'rustica',
  'primal': 'primal',
  'santa cyrilla': 'santa-cyrilla', 'santa lara': 'santa-lara', 'são n': 'sao-n', 'são ruff': 'sao-ruff',
};
const listaId = (nome) => {
  const id = LISTA_IDS[nome.trim().toLowerCase()];
  if (!id) avisar('Lista de magias desconhecida: ' + nome);
  return id;
};

// nomes que diferem entre listas e descrições
const ALIAS_MAGIA = {
  [chave('Conceder Milagres')]: chave('Conceder Milagre'),
  [chave('Controlar a Gravidade')]: chave('Controlar Gravidade'),
  [chave('Círculo de Justiça')]: chave('Círculo da Justiça'),
};
const chaveMagia = (n) => { const k = chave(n); return ALIAS_MAGIA[k] || k; };

// ---------- magias do livro básico ----------
const ESCOLAS = { Abjur: 'Abjuração', Adiv: 'Adivinhação', Conv: 'Convocação', Encan: 'Encantamento', Evoc: 'Evocação', Ilusão: 'Ilusão', Necro: 'Necromancia', Trans: 'Transmutação' };

function camposPontoEVirgula(linha, comDoisPontos) {
  // "**Execução:** padrão; **Alcance:** curto; ..."  ou  "**Escola** X; **Execução** Y"
  const out = {};
  const re = comDoisPontos ? /\*\*([^*]+?):\*\*\s*([^*]*?)\s*(?=[;·]\s*\*\*|$)/g : /\*\*([^*]+?)\*\*\s*([^*]*?)\s*(?=[;·]\s*\*\*|$)/g;
  let m;
  while ((m = re.exec(linha))) out[chave(m[1])] = { rotulo: m[1].trim(), valor: m[2].trim().replace(/\.$/, '') };
  return out;
}

function separarAprimoramentos(corpo) {
  const linhas = corpo.split('\n');
  const desc = [];
  const aprim = [];
  for (const l of linhas) {
    const m = /^- \*\*(.+?):\*\*\s*(.*)$/.exec(l);
    if (m) aprim.push({ custo: m[1].trim(), texto: limpar(m[2]) });
    else if (aprim.length && l.trim() && !l.startsWith('- ')) aprim.push({ custo: null, texto: limpar(l) });
    else desc.push(l);
  }
  return { descricao: limpar(desc.join('\n').replace(/\n{3,}/g, '\n\n')), aprimoramentos: aprim };
}

function magiasLB() {
  const out = [];
  for (const f of ['08-magias-a-i.md', '09-magias-j-z.md']) {
    for (const s of secoes(LB(f))) {
      if (s.nivel !== 3) continue;
      const { nome, pagina } = nomePagina(s.titulo);
      const linhas = s.corpo.split('\n');
      const iCab = linhas.findIndex((l) => l.startsWith('**Listas:**'));
      if (iCab < 0) continue;
      const cab = camposPontoEVirgula(linhas[iCab], true);
      const circulo = cab.circulo ? Number(/\d/.exec(cab.circulo.valor)?.[0]) : null;
      const iEst = linhas.findIndex((l) => l.startsWith('**Execução:**'));
      const est = iEst >= 0 ? camposPontoEVirgula(linhas[iEst], true) : {};
      const resto = linhas.filter((_, i) => i > iCab && i !== iEst).join('\n');
      const { descricao, aprimoramentos } = separarAprimoramentos(resto);
      out.push({
        id: slug(nome), nome, fonte: 'LB', pagina,
        circulo, escola: cab.escola?.valor || null,
        tipo: cab.tipo?.valor || null,
        listasCabecalho: cab.listas?.valor || '',
        execucao: est.execucao?.valor || null,
        alcance: est.alcance?.valor || null,
        alvo: est.alvo?.valor || null, area: est.area?.valor || null, efeito: est.efeito?.valor || null,
        duracao: est.duracao?.valor || null,
        resistencia: est.resistencia?.valor || null,
        descricao, aprimoramentos,
        semDescricao: /sem descrição/.test(s.titulo),
      });
    }
  }
  return out;
}

const DB1 = () => SUP('dragao-brasil-especial-1-herois.md');

function magiasDB() {
  const md = DB1();
  const ini = md.indexOf('## Novas Magias');
  const fim = md.indexOf('**Resumo das novas magias**');
  const out = [];
  for (const s of secoes(md.slice(ini, fim))) {
    if (s.nivel !== 3) continue;
    const { nome, pagina } = nomePagina(s.titulo);
    const linhas = s.corpo.split('\n');
    const cab = /^\*\*(.+?)\s+(\d)\s+\((.+?)\)\*\*/.exec(linhas[0]);
    if (!cab) { avisar('Cabeçalho de magia DB não reconhecido: ' + nome); continue; }
    const listas = cab[1].split(',').map((x) => x.trim());
    const iEst = linhas.findIndex((l) => l.startsWith('**Escola**'));
    const est = camposPontoEVirgula(linhas[iEst], false);
    const resto = linhas.filter((_, i) => i !== 0 && i !== iEst).join('\n');
    const { descricao, aprimoramentos } = separarAprimoramentos(resto);
    out.push({
      id: slug(nome), nome, fonte: 'DB', pagina,
      circulo: Number(cab[2]), escola: cab[3],
      tipo: null, listasCabecalho: listas.join(', '),
      listasDB: listas.map(listaId).filter(Boolean),
      execucao: est.execucao?.valor || null, alcance: est.alcance?.valor || null,
      alvo: est.alvo?.valor || null, area: est.area?.valor || null, efeito: est.efeito?.valor || null,
      duracao: est.duracao?.valor || null, resistencia: est.resistencia?.valor || null,
      descricao, aprimoramentos, semDescricao: false,
    });
  }
  return out;
}

function listasLB(magiasPorChave) {
  const listas = {};
  for (const s of secoes(LB('07-magia-regras-listas.md'))) {
    const m = /^Magias de (?:Clérigo — |Mago — )?(.+?) \(p\./.exec(s.titulo);
    if (!m || s.nivel !== 3) continue;
    const id = listaId(m[1]);
    const porCirculo = {};
    for (const l of s.corpo.split('\n')) {
      const c = /^- \*\*(\d)º círculo \(\d+\):\*\*\s*(.*)$/.exec(l);
      if (!c) continue;
      porCirculo[c[1]] = c[2].replace(/\.$/, '').split(/,\s*/).map((n) => {
        const nome = n.replace(/\s*\([^)]*\)\s*$/, '').trim();
        const mg = magiasPorChave[chaveMagia(nome)];
        if (!mg) { avisar(`Magia da lista ${id} sem descrição: ${nome}`); return null; }
        return mg.id;
      }).filter(Boolean);
    }
    listas[id] = { id, fonte: 'LB', circulos: porCirculo };
  }
  return listas;
}

function listasDB(magiasPorChave) {
  const md = DB1();
  const listas = {};
  const lerTabela = (trecho) => {
    const porCirculo = {};
    for (const l of trecho.split('\n')) {
      const c = /^\|\s*(\d)º(?: Círculo)?\s*\|\s*(.*?)\s*\|$/.exec(l);
      if (!c) continue;
      porCirculo[c[1]] = c[2].split(/,\s*/).map((n) => {
        const nome = n.replace(/\\\*/g, '').replace(/\*\[sic[^\]]*\]\*/, '').replace(/\*/g, '').trim();
        const mg = magiasPorChave[chaveMagia(nome)];
        if (!mg) { avisar('Magia de lista DB sem descrição: ' + nome); return null; }
        return mg.id;
      }).filter(Boolean);
    }
    return porCirculo;
  };
  // Primal
  const pIni = md.indexOf('### Lista de Magia Primal');
  listas.primal = { id: 'primal', fonte: 'DB', circulos: lerTabela(md.slice(pIni, md.indexOf('\n## ', pIni))) };
  // Santos
  for (const s of secoes(md)) {
    const m = /^(Santa Cyrilla|Santa Lara|São N|São Ruff) \(p\./.exec(s.titulo);
    if (!m || s.nivel !== 3) continue;
    const t = s.corpo.slice(s.corpo.indexOf('**Magias de'));
    listas[listaId(m[1])] = { id: listaId(m[1]), fonte: 'DB', circulos: lerTabela(t) };
  }
  return listas;
}

// ---------- perícias ----------
function pericias() {
  const md = LB('05-pericias-poderes.md');
  const out = [];
  const ATR = { For: 'for', Des: 'des', Con: 'con', Int: 'int', Sab: 'sab', Car: 'car' };
  const ini = md.indexOf('## Lista de Perícias');
  const fim = md.indexOf('## Poderes Gerais');
  for (const s of secoes(md.slice(ini, fim))) {
    if (s.nivel !== 3) continue;
    const { nome, pagina } = nomePagina(s.titulo);
    const cab = /^\*\*([^*]+?)\*\*/m.exec(s.corpo);
    if (!cab) { avisar('Perícia sem cabeçalho: ' + nome); continue; }
    const partes = cab[1].split('•').map((x) => x.trim());
    out.push({
      id: slug(nome), nome, pagina, atributo: ATR[partes[0]],
      somenteTreinada: partes.includes('Treinada'),
      penalidadeArmadura: partes.includes('Armadura'),
      texto: limpar(s.corpo.replace(cab[0], '')),
    });
  }
  return out;
}

// ---------- poderes gerais ----------
function poderesGerais() {
  const md = LB('05-pericias-poderes.md');
  const ini = md.indexOf('## Poderes de Combate');
  const fim = md.indexOf('## Observações do conversor');
  const out = [];
  let grupo = null;
  for (const s of secoes(md.slice(ini, fim))) {
    if (s.nivel === 2) { grupo = slug(s.titulo.replace(/^Poderes de /, '').replace(/\s*\(p\..*$/, '')); continue; }
    if (s.nivel !== 3 || /^Tabela/.test(s.titulo)) continue;
    const { nome, pagina } = nomePagina(s.titulo);
    const { texto, preRequisito } = separarPreRequisito(s.corpo);
    out.push({
      id: slug(nome), nome, pagina, grupo, fonte: 'LB',
      texto: texto.replace(PRE_REQ, '').trim(),
      preRequisito,
      repetivel: /(outras|várias) vezes|mais de uma vez/.test(texto),
    });
  }
  return out;
}

// ---------- classes: habilidades e poderes ----------
const CLASSES = ['Bárbaro', 'Bardo', 'Bucaneiro', 'Caçador', 'Cavaleiro', 'Clérigo', 'Druida', 'Ladino', 'Mago', 'Nobre', 'Soldado'];
function classesTexto() {
  const out = {};
  for (const f of ['02-classes-parte1.md', '03-classes-parte2.md']) {
    const md = LB(f);
    const linhas = md.split('\n');
    const inicios = [];
    linhas.forEach((l, i) => {
      const m = /^## (.+?) \(p\. \d+\)$/.exec(l);
      if (m && CLASSES.includes(m[1])) inicios.push({ classe: m[1], linha: i });
      if (/^## (Santos dos Reinos|Observações do conversor)/.test(l)) inicios.push({ classe: null, linha: i });
    });
    inicios.forEach((ini, k) => {
      if (!ini.classe) return;
      const fimL = k + 1 < inicios.length ? inicios[k + 1].linha : linhas.length;
      const trecho = linhas.slice(ini.linha, fimL).join('\n');
      const id = slug(ini.classe);
      const c = { id, nome: ini.classe, descricao: primeiroParagrafo(secoes(trecho)[0].corpoDireto), habilidades: [], poderes: [] };
      let estado = 'habilidades';
      for (const s of secoes(trecho)) {
        if (s.nivel === 1) continue;
        if (/^Poderes de /.test(s.titulo)) { estado = 'poderes'; continue; }
        if (s.nivel !== 3) continue;
        if (/^(Características|Tabela|Habilidades de Classe|Tradiç|Resumo)/.test(s.titulo)) continue;
        const { nome, pagina } = nomePagina(s.titulo);
        const { texto, preRequisito } = separarPreRequisito(s.corpoDireto);
        const item = { id: slug(nome), nome, pagina, texto, preRequisito };
        const lista = estado === 'poderes' ? c.poderes : c.habilidades;
        const dup = lista.find((x) => x.id === item.id);
        if (dup) { dup.texto += '\n\n' + item.texto; continue; }
        lista.push(item);
      }
      out[id] = c;
    });
  }
  return out;
}

// ---------- raças ----------
function racas() {
  const out = {};
  const md = LB('01-introducao-criacao-atributos-racas.md');
  for (const s of secoes(md)) {
    const m = /^(Humano|Anão|Elfo|Gigante|Hobgoblin|Meio-Elfo|Aberrante) \(p\. (\d+)\)$/.exec(s.titulo);
    if (!m || s.nivel !== 3) continue;
    const id = slug(m[1]);
    const habilidades = [];
    for (const h of secoes(s.corpo)) {
      if (h.nivel !== 4) continue;
      const { nome, pagina } = nomePagina(h.titulo);
      habilidades.push({ id: slug(nome), nome, pagina, texto: limpar(h.corpo) });
    }
    const atributos = /^\*\*(.+?)\.\*\*\s*(.*)$/m.exec(s.corpo.slice(s.corpo.indexOf('**Habilidades de Raça**') + 25));
    out[id] = {
      id, nome: m[1], pagina: m[2], fonte: 'LB',
      descricao: primeiroParagrafo(s.corpoDireto.replace(/^>.*$/gm, '')),
      atributosTexto: atributos ? limpar(atributos[1] + '. ' + atributos[2]) : '',
      habilidades,
    };
  }
  // mutações do aberrante
  const mut = out.aberrante.habilidades.find((h) => h.id === 'mutacoes');
  out.aberrante.mutacoes = [];
  for (const l of mut.texto.split('\n')) {
    const b = /^- \*\*(.+?)\.\*\*\s*(.*)$/.exec(l);
    if (b) out.aberrante.mutacoes.push({ id: slug(b[1]), nome: b[1], texto: limpar(b[2]) });
  }
  mut.texto = mut.texto.split('\n')[0];
  // raças da Dragão Brasil
  const db = DB1();
  for (const s of secoes(db)) {
    const m = /^(Cambionte|Nefilim) \(p\. (\d+)\)$/.exec(s.titulo);
    if (!m || s.nivel !== 3) continue;
    const id = slug(m[1]);
    const habilidades = [];
    let atributosTexto = '';
    for (const l of s.corpo.split('\n')) {
      const b = /^- \*\*(.+?)\.\*\*\s*(.*)$/.exec(l);
      if (!b) continue;
      if (/\+\d/.test(b[1])) { atributosTexto = limpar(b[1] + '. ' + b[2]); continue; }
      habilidades.push({ id: slug(b[1]), nome: b[1], pagina: m[2], texto: limpar(b[2]) });
    }
    out[id] = { id, nome: m[1], pagina: m[2], fonte: 'DB', descricao: primeiroParagrafo(s.corpo), atributosTexto, habilidades };
  }
  return out;
}

// ---------- origens ----------
function origens() {
  const md = LB('04-origens-toques-finais.md');
  const fim = md.indexOf('### Tabela 1-16');
  const out = {};
  for (const s of secoes(md.slice(0, fim))) {
    if (s.nivel !== 3) continue;
    const { nome, pagina } = nomePagina(s.titulo);
    const beneficio = campoNegrito(s.corpo, ['Benefício', 'Benefícios']);
    if (!beneficio) continue;
    const id = slug(nome);
    out[id] = { id, nome, pagina, fonte: 'LB', descricao: primeiroParagrafo(s.corpo), beneficio, itens: campoNegrito(s.corpo, ['Itens', 'Item']) };
  }
  return out;
}

// ---------- santos ----------
function santos() {
  const out = {};
  const ler = (md, fonte, nomes) => {
    for (const s of secoes(md)) {
      const m = new RegExp('^(' + nomes + ') \\(p\\. (\\d+)\\)$').exec(s.titulo);
      if (!m || s.nivel !== 3) continue;
      const id = listaId(m[1]);
      out[id] = {
        id, nome: m[1], pagina: m[2], fonte,
        descricao: primeiroParagrafo(s.corpo),
        simbolo: campoNegrito(s.corpo, 'Símbolo Sagrado'),
        norma: campoNegrito(s.corpo, 'Norma'),
        poderConcedido: campoNegrito(s.corpo, 'Poder Concedido'),
      };
    }
  };
  ler(LB('02-classes-parte1.md'), 'LB', 'Santa Crysnia|Santa Imuen|Santo Otto|São Arnaldo|São Theodric');
  ler(DB1(), 'DB', 'Santa Cyrilla|Santa Lara|São N|São Ruff');
  return out;
}

// ---------- tradições arcanas ----------
function tradicoes() {
  const out = {};
  const ler = (md, fonte) => {
    for (const s of secoes(md)) {
      const m = /^Tradição (\S+) \(p\. (\d+)\)$/.exec(s.titulo);
      if (!m || s.nivel !== 3 || !campoNegrito(s.corpo, 'Preço da Magia')) continue;
      const id = slug(m[1]);
      out[id] = {
        id, nome: 'Tradição ' + m[1], pagina: m[2], fonte,
        descricao: primeiroParagrafo(s.corpo.replace(/^\*Tradição arcana.*$/m, '')),
        preco: campoNegrito(s.corpo, 'Preço da Magia'),
        segredoBasico: campoNegrito(s.corpo, 'Segredo Básico'),
        segredoAprimorado: campoNegrito(s.corpo, 'Segredo Aprimorado'),
        segredoSuperior: campoNegrito(s.corpo, 'Segredo Superior'),
      };
    }
  };
  ler(LB('03-classes-parte2.md'), 'LB');
  ler(DB1(), 'DB');
  return out;
}

// ---------- equipamento ----------
function linhasTabela(trecho) {
  return trecho.split('\n').filter((l) => l.startsWith('|') && !/^\|\s*-/.test(l)).map((l) => l.slice(1, -1).split('|').map((c) => c.trim()));
}

function equipamento() {
  const md = LB('06-equipamento.md');
  const armas = [];
  // Tabela 3-4
  const t4 = md.slice(md.indexOf('### Tabela 3-4'), md.indexOf('> Notas de leitura da tabela'));
  let prof = null, proposito = null, empunhadura = null, ultimaArma = null;
  for (const l of t4.split('\n')) {
    const h = /^#### Armas (Simples|Marciais|Exóticas)/.exec(l);
    if (h) { prof = { Simples: 'simples', Marciais: 'marcial', Exóticas: 'exotica' }[h[1]]; continue; }
    if (!l.startsWith('|') || /^\|\s*-/.test(l) || /^\| Arma \|/.test(l)) continue;
    const c = l.slice(1, -1).split('|').map((x) => x.trim());
    const cat = /^\*\*\*(.+)\*\*\*$/.exec(c[0]);
    if (cat) {
      proposito = /Corpo a Corpo/.test(cat[1]) ? 'corpo' : 'distancia';
      empunhadura = /Leves/.test(cat[1]) ? 'leve' : /Uma Mão/.test(cat[1]) ? 'uma' : /Duas Mãos/.test(cat[1]) ? 'duas' : null;
      continue;
    }
    if (c[0].startsWith('↳')) {
      const nome = c[0].replace('↳', '').trim();
      armas.push({ id: slug(nome + ' ' + (ultimaArma?.id || '')), nome, categoria: 'municao', para: ultimaArma?.id, preco: precoPP(c[1]), espacos: espacos(c[6]) });
      continue;
    }
    const a = {
      id: slug(c[0]), nome: c[0], categoria: 'arma', proficiencia: prof, proposito, empunhadura,
      preco: precoPP(c[1]), dano: c[2] === '—' ? null : c[2], critico: c[3] === '—' ? null : c[3],
      alcance: c[4] === '—' ? null : c[4], tipo: c[5] === '—' ? null : c[5], espacos: espacos(c[6]),
    };
    armas.push(a);
    ultimaArma = a;
  }
  // descrições das armas
  const desc = md.slice(md.indexOf('## Descrição das Armas'), md.indexOf('## Armaduras & Escudos'));
  for (const s of secoes(desc)) {
    if (s.nivel < 3) continue;
    const { nome } = nomePagina(s.titulo);
    const a = armas.find((x) => chave(x.nome) === chave(nome));
    if (a) a.texto = limpar(s.corpo);
  }
  // Tabela 3-5
  const armaduras = [];
  const t5 = md.slice(md.indexOf('### Tabela 3-5'), md.indexOf('## Descrição das Armaduras'));
  let tipoA = null;
  for (const c of linhasTabela(t5)) {
    if (c[0] === 'Item') continue;
    const cat = /^\*\*\*(.+)\*\*\*$/.exec(c[0]);
    if (cat) { tipoA = /Leves/.test(cat[1]) ? 'leve' : /Pesadas/.test(cat[1]) ? 'pesada' : 'escudo'; continue; }
    armaduras.push({
      id: slug(c[0]), nome: c[0], categoria: tipoA === 'escudo' ? 'escudo' : 'armadura', peso: tipoA,
      preco: precoPP(c[1]), defesa: Number(c[2].replace('+', '')), penalidade: Number(c[3].replace('–', '-')), espacos: espacos(c[4]),
    });
  }
  const descA = md.slice(md.indexOf('## Descrição das Armaduras'), md.indexOf('## Itens Gerais'));
  for (const s of secoes(descA)) {
    if (s.nivel < 3) continue;
    const { nome } = nomePagina(s.titulo);
    const a = armaduras.find((x) => chave(x.nome) === chave(nome));
    if (a) a.texto = limpar(s.corpo);
  }
  // Tabela 3-6
  const itens = [];
  const t6 = md.slice(md.indexOf('### Tabela 3-6'), md.indexOf('## Equipamento de Aventura'));
  let grupo = null;
  for (const c of linhasTabela(t6)) {
    if (c[0] === 'Item') continue;
    const cat = /^\*\*\*(.+)\*\*\*$/.exec(c[0]);
    if (cat) { grupo = cat[1]; continue; }
    if (grupo === 'Serviços') continue;
    const nome = limpar(c[0]);
    itens.push({ id: slug(nome), nome, categoria: 'item', grupo, preco: precoPP(c[1]), espacos: espacos(c[2]) });
  }
  // descrições dos itens gerais (#### ou ### dentro das seções de itens)
  const descI = md.slice(md.indexOf('## Equipamento de Aventura'), md.indexOf('## Serviços') > 0 ? md.indexOf('## Serviços') : md.indexOf('## Itens Especiais'));
  for (const s of secoes(descI)) {
    if (s.nivel < 3) continue;
    const { nome } = nomePagina(s.titulo);
    // a descrição e a Tabela 3-6 dão nomes diferentes a dois itens de vestuário
    const ALIAS = { robemistico: 'robedemago', vestedacorte: 'trajedacorte' };
    const it = itens.find((x) => chave(x.nome) === chave(nome)) || itens.find((x) => chave(x.nome) === ALIAS[chave(nome)]);
    if (it && !it.texto) it.texto = limpar(s.corpo);
  }
  return { armas, armaduras, itens };
}

/** Itens especiais (LB p. 122–125): melhorias, melhorias de mortífice e Arcanium; itens mágicos (LB p. 277–287). */
function itensEspeciais() {
  const md = LB('06-equipamento.md');
  const melhorias = [];
  const tm = md.slice(md.indexOf('### Melhorias (p. 122)'), md.indexOf('## Arcanium'));
  for (const s of secoes(tm)) {
    const mortifice = s.nivel === 3 && /^(Ceifadora|Mortalha|Necromágico) \(/.test(s.titulo);
    if (s.nivel !== 4 && !mortifice) continue;
    const { nome, pagina } = nomePagina(s.titulo);
    melhorias.push({ id: slug(nome), nome, pagina, texto: limpar(s.corpo), ...(mortifice ? { mortifice: true } : {}) });
  }
  const ta = md.slice(md.indexOf('## Arcanium (p. 125)'), md.indexOf('## Alquimia Mística'));
  const arcanium = { pagina: '125', texto: limpar(ta.split('\n').slice(1).join('\n').split('\n| Magia contida')[0]) };
  const ts = md.slice(md.indexOf('## Itens Superiores (p. 122)'), md.indexOf('### Tabela 3-7'));
  const superiores = { pagina: '122', texto: limpar(ts.split('\n').slice(1).join('\n')) };

  const m13 = LB('13-recompensas-tesouros-itens-magicos.md');
  const lista = m13.slice(m13.indexOf('## Lista de Itens Mágicos'), m13.indexOf('## Observações do conversor'));
  const itensMagicos = [];
  for (const s of secoes(lista)) {
    if (s.nivel !== 3) continue;
    const { nome, pagina } = nomePagina(s.titulo);
    const partes = s.corpo.split(/\n\s*\n/);
    const cab = partes[0].startsWith('*') ? partes.shift() : '';
    const tipo = /^\*(Arma|Armadura|Acessório)\b/.exec(cab);
    const poder = /\((P|M|G)\)/.exec(cab);
    itensMagicos.push({
      id: slug(nome), nome, pagina,
      tipo: tipo ? { Arma: 'arma', Armadura: 'armadura', Acessório: 'acessorio' }[tipo[1]] : null,
      poder: poder ? poder[1] : null,
      ...(/—|Sem ícone/.test(cab) ? { notaConversor: limpar(cab.replace(/^\*|\*$/g, '')) } : {}),
      texto: limpar(partes.join('\n\n')),
    });
  }
  if (melhorias.length < 30) avisar('Poucas melhorias lidas: ' + melhorias.length);
  if (itensMagicos.length !== 112) avisar('Itens mágicos lidos: ' + itensMagicos.length + ' (esperado 112)');
  return { melhorias, arcanium, superiores, itensMagicos };
}

// ---------- montagem ----------
const lb = magiasLB();
const db = magiasDB();
const magias = [...lb, ...db];
const porChave = {};
for (const m of magias) porChave[chave(m.nome)] = m;
const listas = { ...listasLB(porChave), ...listasDB(porChave) };

// magias novas da DB entram nas listas que o cabeçalho delas cita, no círculo do cabeçalho
for (const m of db) {
  for (const l of m.listasDB) {
    if (!listas[l]) { avisar('Lista inexistente para magia DB: ' + l); continue; }
    for (const c of Object.keys(listas[l].circulos)) listas[l].circulos[c] = listas[l].circulos[c].filter((x) => x !== m.id);
    (listas[l].circulos[m.circulo] ||= []).push(m.id);
    (listas[l].adicionadasDB ||= []).push(m.id);
  }
}

const saida = {
  geradoEm: new Date().toISOString().slice(0, 10),
  pericias: pericias(),
  poderesGerais: poderesGerais(),
  classes: classesTexto(),
  racas: racas(),
  origens: origens(),
  santos: santos(),
  tradicoes: tradicoes(),
  magias, listas,
  ...equipamento(),
  ...itensEspeciais(),
};

// conferências
const conta = (o) => Object.keys(o).length;
const resumo = {
  pericias: saida.pericias.length, poderesGerais: saida.poderesGerais.length, classes: conta(saida.classes),
  racas: conta(saida.racas), origens: conta(saida.origens), santos: conta(saida.santos), tradicoes: conta(saida.tradicoes),
  magias: magias.length, listas: Object.fromEntries(Object.entries(listas).map(([k, v]) => [k, Object.values(v.circulos).map((x) => x.length).join('/')])),
  armas: saida.armas.length, armaduras: saida.armaduras.length, itens: saida.itens.length,
  melhorias: saida.melhorias.length, itensMagicos: saida.itensMagicos.length,
};

const js = '/* Gerado por ferramentas/gerar-dados.mjs a partir dos livros convertidos. Não edite à mão. */\n'
  + '(function (raiz) {\n  raiz.GHANOR = raiz.GHANOR || {};\n  raiz.GHANOR.gerado = ' + JSON.stringify(saida) + ';\n})(typeof window !== "undefined" ? window : globalThis);\n';
fs.writeFileSync(path.join(RAIZ, 'js', 'dados', 'gerado.js'), js);
console.log(JSON.stringify(resumo, null, 1));
if (avisos.length) console.log('AVISOS:\n- ' + avisos.join('\n- '));
