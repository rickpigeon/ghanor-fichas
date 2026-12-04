/*
 * Motor de regras: recebe o estado das escolhas e devolve a ficha calculada.
 * Tudo aqui segue o livro básico (LB) e a Dragão Brasil Especial (DB);
 * as páginas estão nos comentários.
 */
(function (raiz) {
  const G = raiz.GHANOR;
  const D = () => G.dados;

  const ATRS = ['for', 'des', 'con', 'int', 'sab', 'car'];
  const NOME_ATR = { for: 'Força', des: 'Destreza', con: 'Constituição', int: 'Inteligência', sab: 'Sabedoria', car: 'Carisma' };
  const ABREV = { for: 'For', des: 'Des', con: 'Con', int: 'Int', sab: 'Sab', car: 'Car' };
  const ATR_POR_ABREV = { for: 'for', des: 'des', con: 'con', int: 'int', sab: 'sab', car: 'car' };
  // Tabela 1-1 (LB p. 15)
  const CUSTO_PONTOS = { '-1': -1, 0: 0, 1: 1, 2: 2, 3: 4, 4: 7 };
  const PONTOS_TOTAL = 10;
  const converterRolagem = (n) => (n <= 7 ? -2 : n <= 9 ? -1 : n <= 11 ? 0 : n <= 13 ? 1 : n <= 15 ? 2 : n <= 17 ? 3 : 4);
  // custo por círculo (LB p. 129)
  const CUSTO_CIRCULO = { 1: 1, 2: 3, 3: 6, 4: 10, 5: 15 };
  const OFICIOS = ['alquimista', 'armeiro', 'artesão', 'alfaiate', 'cozinheiro', 'escriba', 'marinheiro', 'ourives', 'pedreiro', 'fazendeiro', 'pescador', 'estalajadeiro', 'pintor'];
  const PROFICIENCIAS = { marcial: 'Armas marciais', exotica: 'Armas exóticas', pesada: 'Armaduras pesadas', escudo: 'Escudos' };

  const dec = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
  const treinoBonus = (nivel) => (nivel >= 15 ? 6 : nivel >= 7 ? 4 : 2); // LB p. 75
  const sinal = (n) => (n >= 0 ? '+' + n : '–' + Math.abs(n));
  const rolar = (expr) => {
    const m = /^(\d+)d(\d+)$/.exec(expr);
    let t = 0;
    for (let i = 0; i < Number(m[1]); i++) t += 1 + Math.floor(Math.random() * Number(m[2]));
    return t;
  };

  function estadoNovo() {
    return {
      versao: 1,
      nivel: 1,
      fontes: { db: true },
      atributos: { metodo: 'pontos', base: { for: 0, des: 0, con: 0, int: 0, sab: 0, car: 0 }, rolagens: [], atribuicao: {} },
      raca: null, classe: null, origem: null,
      escolhas: {},
      equipamento: { armaSimples: null, armaMarcial: null, armadura: null, dinheiroInicial: null, origem: {}, compras: [], emUso: {}, extras: [] },
      magias: [],
      descricao: { personagem: '', jogador: '', idade: '', aparencia: '', personalidade: '', historico: '', objetivo: '' },
    };
  }

  // ---------- atributos ----------
  function atributosBase(estado) {
    const a = estado.atributos;
    const base = {};
    if (a.metodo === 'rolagem') {
      ATRS.forEach((k) => {
        const i = a.atribuicao[k];
        base[k] = i == null || a.rolagens[i] == null ? 0 : converterRolagem(a.rolagens[i]);
      });
    } else {
      ATRS.forEach((k) => { base[k] = Number(a.base[k]) || 0; });
    }
    return base;
  }
  function pontosGastos(base) {
    return ATRS.reduce((s, k) => s + (CUSTO_PONTOS[base[k]] ?? 99), 0);
  }

  // ---------- fontes de efeitos ----------
  const ch = (prefixo, id) => prefixo + ':' + id;

  function coletarFontes(estado) {
    const d = D();
    const E = estado.escolhas;
    const fontes = [];
    const add = (f) => { fontes.push({ efeitos: [], escolhas: [], ...f }); return f; };
    const comChave = (prefixo, escolhas) => (escolhas || []).map((e) => ({ ...e, chave: ch(prefixo, e.id) }));

    const raca = d.racasPorId[estado.raca];
    if (raca) {
      add({ chave: 'raca', tipo: 'raca', nome: raca.nome, efeitos: raca.efeitos, escolhas: comChave('raca', raca.escolhas) });
      raca.habilidades.forEach((h) => add({
        chave: 'raca.' + h.id, tipo: 'habilidade-raca', nome: h.nome, pagina: h.pagina, livro: raca.fonte, resumo: h.resumo, texto: h.texto,
        efeitos: h.efeitos || [], escolhas: comChave('raca.' + h.id, h.escolhas), rd: h.rd,
      }));
      if (raca.mutacoes) {
        const sel = E['raca.mutacoes:mutacoes'] || [];
        sel.forEach((mid) => {
          const m = raca.mutacoes.find((x) => x.id === mid);
          if (m) add({ chave: 'mutacao.' + m.id, tipo: 'mutacao', nome: m.nome, pagina: raca.pagina, livro: 'LB', resumo: m.resumo, texto: m.texto, efeitos: m.efeitos || [], escolhas: comChave('mutacao.' + m.id, m.escolhas), arma: m.arma });
        });
      }
    }

    const classe = d.classesPorId[estado.classe];
    if (classe) {
      add({ chave: 'classe', tipo: 'classe', nome: classe.nome, efeitos: classe.efeitos, escolhas: comChave('classe', classe.escolhas) });
      const santoEscolhido = classe.id === 'clerigo' ? d.santosPorId[E['classe:santo']] : null;
      classe.nivel1.forEach((h) => add({ chave: 'classe.' + h.id, tipo: 'habilidade-classe', nome: h.nome.replace('<Santo>', santoEscolhido ? santoEscolhido.nome : 'um Santo'), pagina: h.pagina, livro: 'LB', resumo: h.resumo, texto: h.texto }));
      if (classe.id === 'clerigo') {
        const s = d.santosPorId[E['classe:santo']];
        if (s) add({ chave: 'santo', tipo: 'santo', nome: s.nome, pagina: s.pagina, livro: s.fonte, resumo: s.resumo, texto: s.poderConcedido, efeitos: s.efeitos, santo: s });
      }
      if (classe.id === 'mago') {
        const t = d.tradicoesPorId[E['classe:tradicao']];
        if (t) add({ chave: 'tradicao', tipo: 'tradicao', nome: t.nome, pagina: t.pagina, livro: t.fonte, resumo: 'Segredo básico: ' + t.resumo, texto: t.segredoBasico, escolhas: comChave('tradicao', t.escolhas), tradicao: t });
      }
    }

    const origem = d.origensPorId[estado.origem];
    if (origem) add({ chave: 'origem', tipo: 'origem', nome: origem.nome, pagina: origem.pagina, livro: 'LB', resumo: origem.resumo, texto: origem.beneficio, efeitos: origem.efeitos, escolhas: comChave('origem', origem.escolhas), origem: true });
    const o2 = raca && raca.id === 'meio-elfo' ? d.origensPorId[E['raca.longa-infancia:origem']] : null;
    if (o2) add({ chave: 'origem2', tipo: 'origem', nome: o2.nome + ' (Longa Infância)', pagina: o2.pagina, livro: 'LB', resumo: o2.resumo, texto: o2.beneficio, efeitos: o2.efeitos, escolhas: comChave('origem2', o2.escolhas), origem: true });

    // escolhas que viram efeitos ou novas fontes
    const poderesEscolhidos = [];
    const expandir = (f) => {
      f.escolhas.forEach((e) => {
        const v = E[e.chave];
        if (v == null) return;
        if (e.tipo === 'atributos') [...new Set(v || [])].slice(0, e.quantidade).filter((a) => !(e.excluir || []).includes(a)).forEach((a) => f.efeitos = f.efeitos.concat({ t: 'atr', a, v: e.valor }));
        else if (e.tipo === 'pericias') (v || []).slice(0, e.quantidade).forEach((p) => f.efeitos = f.efeitos.concat({ t: 'treino', p }));
        else if (e.tipo === 'oficio' && v) f.efeitos = f.efeitos.concat({ t: 'treino', p: 'oficio:' + v });
        else if (e.tipo === 'magia' && v && v.id) f.efeitos = f.efeitos.concat({ t: 'magia', id: v.id, atr: v.atr || (e.atributos || ['car'])[0] });
        else if (e.tipo === 'poder' && v && v.id) poderesEscolhidos.push({ chave: e.chave, id: v.id, param: v.param, de: f.nome });
        else if (e.tipo === 'versatil') {
          (v.pericias || []).forEach((p) => f.efeitos = f.efeitos.concat({ t: 'treino', p, escolhida: true }));
          if (v.poder && v.poder.id) poderesEscolhidos.push({ chave: e.chave + '.poder', id: v.poder.id, param: v.poder.param, de: f.nome });
        }
      });
    };
    fontes.forEach(expandir);

    poderesEscolhidos.forEach((pe) => {
      const p = d.poderesPorId[pe.id];
      if (!p) return;
      let efeitos = p.efeitos.slice();
      let nome = p.nome;
      if (p.parametro && pe.param) {
        if (pe.id === 'treinamento-em-pericia') efeitos = efeitos.concat({ t: 'treino', p: pe.param, escolhida: true });
        if (pe.id === 'proficiencia') efeitos = efeitos.concat({ t: 'proficiencia', v: pe.param });
        if (pe.id === 'foco-em-arma') efeitos = efeitos.concat({ t: 'armaBonus', arma: pe.param, ataque: 2, dano: 0 });
        nome += ' (' + rotuloParametro(p.parametro.tipo, pe.param) + ')';
      }
      add({ chave: 'poder.' + pe.chave, tipo: 'poder', nome, pagina: p.pagina, livro: 'LB', resumo: null, texto: p.texto, efeitos, poder: p, param: pe.param, de: pe.de, escolhaChave: pe.chave });
    });

    // perícias de classe e de Inteligência entram como treino escolhido
    if (classe) {
      const efs = [];
      classe.fixas.forEach((p) => efs.push({ t: 'treino', p, fixa: true }));
      classe.ou.forEach((par, i) => { const v = E['classe:ou' + i]; if (v) efs.push({ t: 'treino', p: v, fixa: true }); });
      (E['classe:pericias'] || []).forEach((p) => efs.push({ t: 'treino', p, escolhida: true }));
      add({ chave: 'classe.pericias', tipo: 'pericias-classe', nome: 'Perícias de ' + classe.nome, efeitos: efs, oculta: true });
    }
    const intEscolhidas = E['int:pericias'] || [];
    if (intEscolhidas.length) add({ chave: 'int.pericias', tipo: 'pericias-int', nome: 'Perícias por Inteligência', efeitos: intEscolhidas.map((p) => ({ t: 'treino', p, escolhida: true })), oculta: true });

    return fontes;
  }

  function rotuloParametro(tipo, v) {
    const d = D();
    if (tipo === 'pericia') return nomePericia(v);
    if (tipo === 'proficiencia') return PROFICIENCIAS[v] || v;
    if (tipo === 'arma') return (d.catalogo[v] || {}).nome || v;
    if (tipo === 'magia') return (d.magias[v] || {}).nome || v;
    return v;
  }
  function nomePericia(id) {
    const [base, esp] = id.split(':');
    const p = D().periciasPorId[base];
    return (p ? p.nome : base) + (esp ? ' (' + esp + ')' : '');
  }

  // ---------- equipamento ----------
  function montarItens(estado, ctx) {
    const d = D();
    const eq = estado.equipamento;
    const itens = [];
    const add = (o) => itens.push({ qtd: 1, ...o });
    const doCatalogo = (ref, extra) => {
      const c = d.catalogo[ref];
      if (!c) return null;
      return { ref, nome: c.nome, espacosUn: c.espacos || 0, categoria: c.categoria, dados: c, ...extra };
    };

    d.kitInicial.forEach((r) => add({ ...doCatalogo(r), chave: 'kit.' + r, origem: 'Equipamento inicial' }));
    if (eq.armaSimples) add({ ...doCatalogo(eq.armaSimples), chave: 'inicial.simples', origem: 'Equipamento inicial' });
    if (eq.armaMarcial && ctx.prof.has('marcial')) add({ ...doCatalogo(eq.armaMarcial), chave: 'inicial.marcial', origem: 'Equipamento inicial' });
    if (eq.armadura && !(ctx.classe && ctx.classe.semArmadura)) add({ ...doCatalogo(eq.armadura), chave: 'inicial.armadura', origem: 'Equipamento inicial' });
    if (ctx.prof.has('escudo') && !(ctx.classe && ctx.classe.semArmadura)) add({ ...doCatalogo('escudo-leve'), chave: 'inicial.escudo', origem: 'Equipamento inicial' });

    let dinheiro = Number(eq.dinheiroInicial) || 0;
    const origem = d.origensPorId[estado.origem];
    if (origem) {
      origem.itens.forEach((it, i) => {
        const k = 'origem.' + i;
        const esc = eq.origem[i];
        const o = { origem: 'Origem: ' + origem.nome };
        if (it.ref) add({ ...doCatalogo(it.ref), ...o, chave: k, qtd: it.qtd || 1, nome: (it.nome || d.catalogo[it.ref].nome) + (it.deEscolha && estado.escolhas['origem:' + it.deEscolha] ? ' (' + estado.escolhas['origem:' + it.deEscolha] + ')' : '') });
        else if (it.arma) add({ ...doCatalogo(it.arma), ...o, chave: k, nome: it.nome });
        else if (it.nome) add({ nome: it.nome + (it.deEscolha && estado.escolhas['origem:' + it.deEscolha] ? ': ' + estado.escolhas['origem:' + it.deEscolha] : ''), espacosUn: it.espacos || 0, categoria: 'item', ...o, chave: k });
        else if (it.escolha === 'arma') { if (esc) add({ ...doCatalogo(esc), ...o, chave: k, nome: d.catalogo[esc].nome + ' (' + it.rotulo.replace(/^Uma? /, '').toLowerCase() + ')' }); }
        else if (it.alternativa) { if (esc != null) it.alternativa[esc].forEach((a, j) => add({ ...doCatalogo(a.ref), ...o, chave: k + '.' + j })); }
        else if (it.livre) { if (esc && (esc.texto || esc.ref)) add(esc.ref ? { ...doCatalogo(esc.ref), ...o, chave: k, nome: d.catalogo[esc.ref].nome + (esc.texto ? ' — ' + esc.texto : '') } : { nome: esc.texto, espacosUn: Number(esc.espacos) || 0, categoria: 'item', ...o, chave: k }); }
        else if (it.dinheiro) dinheiro += Number(esc) || 0;
      });
    }
    // Espólio do nobre
    const esp = estado.escolhas['classe:espolio'];
    if (ctx.classe && ctx.classe.id === 'nobre' && esp && (esp.texto || esp.ref)) {
      add(esp.ref ? { ...doCatalogo(esp.ref), chave: 'espolio', origem: 'Espólio', nome: d.catalogo[esp.ref].nome + (esp.texto ? ' — ' + esp.texto : '') } : { nome: esp.texto, espacosUn: Number(esp.espacos) || 0, categoria: 'item', chave: 'espolio', origem: 'Espólio' });
    }
    // armas naturais (mutação Mordida)
    ctx.fontes.filter((f) => f.arma).forEach((f) => add({ nome: f.arma.nome, espacosUn: 0, categoria: 'arma', dados: { ...f.arma, id: 'natural-' + f.chave }, chave: 'natural.' + f.chave, origem: f.nome, natural: true }));
    // compras
    let gasto = 0;
    (eq.compras || []).forEach((c, i) => {
      const it = doCatalogo(c.ref);
      if (!it) return;
      add({ ...it, chave: 'compra.' + i, qtd: Number(c.qtd) || 1, origem: 'Comprado' });
      gasto += (it.dados.preco || 0) * (Number(c.qtd) || 1);
    });
    (eq.extras || []).forEach((x, i) => { if (x.nome) add({ nome: x.nome, espacosUn: Number(x.espacos) || 0, categoria: 'item', chave: 'extra.' + i, origem: 'Anotado à mão' }); });

    itens.forEach((it) => {
      it.espacos = (it.espacosUn || 0) * it.qtd;
      const usavel = it.categoria === 'armadura' || it.categoria === 'escudo' || /^elmo-/.test(it.ref || '');
      it.usavel = usavel;
      if (usavel) it.emUso = eq.emUso[it.chave] !== undefined ? !!eq.emUso[it.chave] : true;
    });
    return { itens, dinheiro: Math.round((dinheiro - gasto) * 10) / 10, gasto, dinheiroBruto: dinheiro };
  }

  // ---------- pré-requisitos ----------
  function avaliarPreRequisito(texto, f, ignorarPoder) {
    if (!texto || /^—/.test(texto)) return { ok: true, faltas: [], desconhecidos: [] };
    const faltas = [];
    const desconhecidos = [];
    const d = D();
    const treinado = (nome) => {
      const n = d.semAcento(nome.trim()).toLowerCase();
      const of = /^oficio\s*\((.+)\)$/.exec(n);
      if (of) {
        if (/qualquer/.test(of[1])) return f.treinadas.some((t) => t.startsWith('oficio'));
        return f.treinadas.some((t) => d.semAcento(t) === 'oficio:' + of[1].trim());
      }
      const id = d.slug(nome);
      return f.treinadas.some((t) => t.split(':')[0] === id);
    };
    const temPoder = (nome) => f.poderesIds.filter((x) => x !== ignorarPoder).includes(d.slug(nome));
    const clausulas = texto.replace(/\.$/, '').split(/,\s*/);
    for (const c0 of clausulas) {
      const c = c0.trim();
      let m;
      if ((m = /^(For|Des|Con|Int|Sab|Car)\s+(-?\d+)$/i.exec(c))) {
        const a = m[1].toLowerCase();
        if (f.atributos[a] < Number(m[2])) faltas.push(`${ABREV[a]} ${m[2]} (você tem ${f.atributos[a]})`);
      } else if ((m = /^treinado (?:em|na perícia) (.+)$/i.exec(c))) {
        if (/perícia escolhida/.test(c)) continue;
        const partes = m[1].split(/\s+e\s+/);
        partes.forEach((p) => {
          const alternativas = p.split(/\s+ou\s+/).map((x) => x.replace(/\(.*?(parceiro).*?\)/, '').trim());
          if (!alternativas.some(treinado)) faltas.push('treinado em ' + p);
        });
      } else if ((m = /^(\d+)º nível de personagem$/.exec(c))) {
        if (f.nivel < Number(m[1])) faltas.push(c);
      } else if ((m = /^(\d+)º nível de (.+)$/.exec(c))) {
        if (!(f.classe && d.slug(m[2]) === f.classe.id && f.nivel >= Number(m[1]))) faltas.push(c);
      } else if (/^proficiência com armaduras pesadas$/i.test(c)) {
        if (!f.prof.has('pesada')) faltas.push(c);
      } else if (/^proficiência com escudos$/i.test(c)) {
        if (!f.prof.has('escudo')) faltas.push(c);
      } else if (/^proficiência com a arma$/i.test(c)) {
        continue;
      } else if (/^(lançar magias|habilidade de classe Magias)/i.test(c)) {
        const circ = /(\d)º círculo/.exec(c);
        if (!f.conjurador) faltas.push('lançar magias');
        else if (circ && f.circuloMax < Number(circ[1])) faltas.push(c);
      } else {
        const alternativas = c.split(/\s+ou\s+/);
        const conhecidos = alternativas.filter((a) => d.poderesPorId[d.slug(a)] || (f.classe && f.classe.poderesClasse.find((p) => p.id === d.slug(a))));
        if (conhecidos.length === alternativas.length) {
          if (!alternativas.some(temPoder)) faltas.push(c);
        } else desconhecidos.push(c);
      }
    }
    return { ok: faltas.length === 0 && desconhecidos.length === 0 ? true : faltas.length ? false : null, faltas, desconhecidos };
  }

  // ---------- cálculo principal ----------
  function calcular(estado) {
    const d = D();
    const nivel = estado.nivel || 1;
    const avisos = [];
    const pendencias = [];
    const E = estado.escolhas;
    const fontes = coletarFontes(estado);
    const efeitos = [];
    fontes.forEach((f) => f.efeitos.forEach((e) => efeitos.push({ ...e, fonte: f })));
    const somar = (t, filtro) => efeitos.filter((e) => e.t === t && (!filtro || filtro(e))).reduce((s, e) => s + (e.v || 0), 0);
    const tem = (t) => efeitos.some((e) => e.t === t);
    const classe = d.classesPorId[estado.classe] || null;
    const raca = d.racasPorId[estado.raca] || null;

    // atributos
    const base = atributosBase(estado);
    const atributos = { ...base };
    const atrDetalhe = Object.fromEntries(ATRS.map((a) => [a, [{ de: 'Base', v: base[a] }]]));
    efeitos.filter((e) => e.t === 'atr').forEach((e) => { atributos[e.a] += e.v; atrDetalhe[e.a].push({ de: e.fonte.nome, v: e.v }); });
    const gastos = estado.atributos.metodo === 'pontos' ? pontosGastos(base) : null;

    // proficiências
    const prof = new Set();
    (classe ? classe.proficiencias : []).forEach((p) => prof.add(p));
    efeitos.filter((e) => e.t === 'proficiencia').forEach((e) => prof.add(e.v));

    // treinamento (ordem: classe fixa → origens → escolhas), LB p. 63
    const treinadas = [];
    const treinoFonte = {};
    const extraOrigem = [];
    const repetidas = [];
    const fasesTreino = [
      efeitos.filter((e) => e.t === 'treino' && e.fixa),
      efeitos.filter((e) => e.t === 'treino' && e.fonte.origem),
      efeitos.filter((e) => e.t === 'treino' && !e.fixa && !e.fonte.origem),
    ];
    fasesTreino.forEach((lista, fase) => lista.forEach((e) => {
      if (treinadas.includes(e.p)) {
        if (fase === 1) extraOrigem.push({ p: e.p, v: 2, de: e.fonte.nome + ' (já treinada)' });
        else repetidas.push({ p: e.p, de: e.fonte.nome });
        return;
      }
      treinadas.push(e.p);
      treinoFonte[e.p] = e.fonte.nome;
    }));
    repetidas.forEach((r) => avisos.push(`${nomePericia(r.p)} foi escolhida duas vezes (${r.de}). Troque uma das escolhas.`));

    // magia: atributo-chave
    let atrMagia = null;
    if (classe && classe.magias) {
      atrMagia = classe.magias.atributo;
      const alt = efeitos.find((e) => e.t === 'atrMagiaArcana');
      if (alt && classe.magias.tipo === 'arcana' && atrMagia === 'int') atrMagia = alt.a;
    }
    const conjurador = !!(classe && classe.magias);
    const circuloMax = conjurador ? 1 : 0;

    // equipamento
    const ctxEq = { prof, classe, fontes };
    const eq = montarItens(estado, ctxEq);
    const emUso = eq.itens.filter((i) => i.usavel && i.emUso);
    const armadura = emUso.find((i) => i.categoria === 'armadura');
    const escudo = emUso.find((i) => i.categoria === 'escudo');
    if (emUso.filter((i) => i.categoria === 'armadura').length > 1) avisos.push('Mais de uma armadura marcada como "em uso"; só a primeira conta.');
    if (emUso.filter((i) => i.categoria === 'escudo').length > 1) avisos.push('Mais de um escudo marcado como "em uso"; só o primeiro conta.');
    const pesada = armadura && armadura.dados.peso === 'pesada';
    if (pesada && !prof.has('pesada')) avisos.push(`Você não é proficiente com armaduras pesadas: a penalidade de ${armadura.nome} vale em todas as perícias de For e Des (LB p. 107).`);
    if (escudo && !prof.has('escudo')) avisos.push(`Você não é proficiente com escudos: a penalidade de ${escudo.nome} vale em todas as perícias de For e Des (LB p. 107).`);
    if (classe && classe.semArmadura && armadura) avisos.push('Magos começam sem armadura (LB p. 95).');
    if (classe && classe.armadurasPermitidas) emUso.filter((i) => (i.categoria === 'armadura' || i.categoria === 'escudo') && !classe.armadurasPermitidas.includes(i.ref)).forEach((i) => avisos.push(`Devoto da Natureza: druidas não usam armaduras e escudos de metal (${i.nome}). Violar a restrição tira todos os PM (LB p. 46).`));
    const santo = fontes.find((f) => f.tipo === 'santo');
    if (santo && santo.santo.semArmaduraPesada && pesada) avisos.push(`A norma de ${santo.nome} proíbe armaduras pesadas.`);
    if (santo && santo.santo.semCortePerfuracao) eq.itens.filter((i) => i.categoria === 'arma' && /Corte|Perfuração/.test(i.dados.tipo || '')).forEach((i) => avisos.push(`A norma de São Arnaldo proíbe armas de corte ou perfuração (${i.nome}).`));
    if (raca && raca.id === 'gigante' && armadura) avisos.push('Gigantes só vestem armaduras feitas para seu tamanho (LB p. 20).');

    // carga (LB p. 97)
    const forca = atributos.for;
    const limiteCarga = 10 + (forca >= 0 ? 2 * forca : forca) + somar('carga');
    const carga = eq.itens.reduce((s, i) => s + (i.espacos || 0), 0);
    const sobrecarregado = carga > limiteCarga;
    if (carga > 2 * limiteCarga) avisos.push(`Carga ${dec(carga)} passa do dobro do limite (${2 * limiteCarga}): impossível carregar tudo.`);
    else if (sobrecarregado) avisos.push(`Sobrecarregado: ${dec(carga)} de ${limiteCarga} espaços (penalidade de armadura –5 e –3m de deslocamento).`);
    const limiteVestidos = 4 + somar('vestidos');

    // penalidade de armadura
    let penArmadura = (armadura ? armadura.dados.penalidade : 0) + (escudo ? escudo.dados.penalidade : 0) + (sobrecarregado ? -5 : 0);
    // item sem proficiência: a penalidade dele vale em todas as perícias de For e Des (LB p. 107)
    const penNaoProf = (pesada && !prof.has('pesada') ? armadura.dados.penalidade : 0) + (escudo && !prof.has('escudo') ? escudo.dados.penalidade : 0);

    // perícias
    const metade = Math.floor(nivel / 2);
    const treinoV = treinoBonus(nivel);
    const linhasPericia = [];
    const atrDaPericia = (p) => {
      let a = p.atributo;
      const troca = efeitos.find((e) => e.t === 'atrPericia' && e.p === p.id);
      if (troca) a = troca.a;
      const max = efeitos.filter((e) => e.t === 'atrPericiaMax' && e.p === p.id);
      max.forEach((e) => { if (atributos[e.a] > atributos[a]) a = e.a; });
      return a;
    };
    const elmos = emUso.filter((i) => /^elmo-/.test(i.ref || ''));
    const linhaDe = (p, idCompleto) => {
      const a = atrDaPericia(p);
      const treinada = treinadas.includes(idCompleto);
      const det = [];
      let outros = 0;
      efeitos.filter((e) => e.t === 'pericia' && (e.p === p.id || e.p === idCompleto)).forEach((e) => { outros += e.v; det.push({ de: e.fonte.nome, v: e.v }); });
      extraOrigem.filter((x) => x.p === idCompleto).forEach((x) => { outros += x.v; det.push({ de: x.de, v: x.v }); });
      efeitos.filter((e) => e.t === 'somaAtrPericia' && e.p === p.id).forEach((e) => { outros += atributos[e.a]; det.push({ de: `${e.fonte.nome} (${ABREV[e.a]})`, v: atributos[e.a] }); });
      if (['fortitude', 'reflexos', 'vontade'].includes(p.id)) {
        efeitos.filter((e) => e.t === 'resist').forEach((e) => { outros += e.v; det.push({ de: e.fonte.nome, v: e.v }); });
        if (pesada) efeitos.filter((e) => e.t === 'resistArmaduraPesada').forEach((e) => { outros += e.v; det.push({ de: e.fonte.nome, v: e.v }); });
      }
      if (penArmadura && p.penalidadeArmadura) { outros += penArmadura; det.push({ de: 'Penalidade de armadura', v: penArmadura }); }
      else if (penNaoProf && ['for', 'des'].includes(a)) { outros += penNaoProf; det.push({ de: 'Armadura/escudo sem proficiência', v: penNaoProf }); }
      if (['iniciativa', 'percepcao'].includes(p.id)) elmos.forEach((el) => {
        let v = el.ref === 'elmo-pesado' ? (prof.has('pesada') ? -2 : -5) : (prof.has('pesada') ? 0 : -2);
        if (v) { outros += v; det.push({ de: el.nome, v }); }
      });
      const treino = treinada ? treinoV : 0;
      return {
        id: idCompleto, base: p.id, nome: nomePericia(idCompleto), atributo: a, metadeNivel: metade, atrValor: atributos[a],
        treinada, treino, outros, total: metade + atributos[a] + treino + outros, detalhes: det,
        somenteTreinada: p.somenteTreinada, penalidadeArmadura: p.penalidadeArmadura, fonteTreino: treinoFonte[idCompleto] || null,
        utilizavel: treinada || !p.somenteTreinada,
      };
    };
    d.pericias.forEach((p) => {
      if (p.id === 'oficio') {
        const ofs = treinadas.filter((t) => t.startsWith('oficio:'));
        if (!ofs.length) linhasPericia.push(linhaDe(p, 'oficio'));
        ofs.forEach((o) => linhasPericia.push(linhaDe(p, o)));
      } else linhasPericia.push(linhaDe(p, p.id));
    });
    const pericia = (id) => linhasPericia.find((l) => l.id === id) || linhasPericia.find((l) => l.base === id);

    // PV (LB p. 70; classes p. 26–62)
    let pv = null, pvDet = [];
    if (classe) {
      const con = atributos.con;
      pvDet.push({ de: `${classe.nome} (1º nível)`, v: classe.pv1 }, { de: 'Constituição', v: con });
      let total = classe.pv1 + con;
      for (let n = 2; n <= nivel; n++) total += Math.max(1, classe.pvNivel + con);
      efeitos.filter((e) => e.t === 'pv1').forEach((e) => { total += e.v; pvDet.push({ de: e.fonte.nome, v: e.v }); });
      efeitos.filter((e) => e.t === 'pvNivel').forEach((e) => { total += e.v * nivel; pvDet.push({ de: e.fonte.nome, v: e.v * nivel }); });
      efeitos.filter((e) => e.t === 'pvNivelSeguinte').forEach((e) => { if (nivel > 1) { total += e.v * (nivel - 1); pvDet.push({ de: e.fonte.nome, v: e.v * (nivel - 1) }); } });
      efeitos.filter((e) => e.t === 'pvAtr').forEach((e) => { total += atributos[e.a]; pvDet.push({ de: `${e.fonte.nome} (${ABREV[e.a]})`, v: atributos[e.a] }); });
      pv = Math.max(1, total);
    }

    // PM
    let pm = null, pmDet = [];
    if (classe) {
      let total = classe.pmNivel * nivel;
      pmDet.push({ de: classe.nome, v: total });
      if (atrMagia) { total += atributos[atrMagia]; pmDet.push({ de: `Magias (${ABREV[atrMagia]})`, v: atributos[atrMagia] }); }
      efeitos.filter((e) => e.t === 'pm').forEach((e) => { total += e.v; pmDet.push({ de: e.fonte.nome, v: e.v }); });
      efeitos.filter((e) => e.t === 'pmNivel').forEach((e) => { total += e.v * nivel; pmDet.push({ de: e.fonte.nome, v: e.v * nivel }); });
      efeitos.filter((e) => e.t === 'pmMeioNivel').forEach((e) => { const v = e.v * Math.floor(nivel / 2); if (v) { total += v; pmDet.push({ de: e.fonte.nome, v }); } });
      pm = Math.max(0, total);
    }

    // Defesa (LB p. 71)
    let atrDef = 'des';
    const alternativo = efeitos.find((e) => e.t === 'defesaAtrAlternativo');
    if (alternativo && atributos[alternativo.a] > atributos.des) atrDef = alternativo.a;
    const valorAtrDef = pesada ? 0 : atributos[atrDef];
    let bonusArmadura = armadura ? armadura.dados.defesa : 0;
    let bonusEscudo = escudo ? escudo.dados.defesa + somar('escudoBonus') : 0;
    let defOutros = 0;
    const defDet = [];
    efeitos.filter((e) => e.t === 'defesa').forEach((e) => { defOutros += e.v; defDet.push({ de: e.fonte.nome, v: e.v }); });
    efeitos.filter((e) => e.t === 'defesaAtrLimitado').forEach((e) => {
      if (pesada) return;
      const v = Math.max(0, Math.min(atributos[e.a], nivel));
      if (v) { defOutros += v; defDet.push({ de: `${e.fonte.nome} (${ABREV[e.a]})`, v }); }
    });
    if (pesada) efeitos.filter((e) => e.t === 'defesaArmaduraPesada').forEach((e) => { defOutros += e.v; defDet.push({ de: e.fonte.nome, v: e.v }); });
    const defesa = { total: 10 + valorAtrDef + bonusArmadura + bonusEscudo + defOutros, atributo: pesada ? null : atrDef, valorAtributo: valorAtrDef, armadura: bonusArmadura, escudo: bonusEscudo, outros: defOutros, detalhes: defDet, nomeArmadura: armadura && armadura.nome, nomeEscudo: escudo && escudo.nome, penalidade: penArmadura };

    // deslocamento (LB p. 71)
    const baseDesl = efeitos.filter((e) => e.t === 'deslocBase').reduce((m, e) => e.v, 9);
    let deslocamento = baseDesl + somar('desloc');
    const semReducao = tem('semReducaoArmadura');
    if (pesada && !semReducao && !tem('semReducaoArmaduraPesada')) deslocamento -= 3;
    if (sobrecarregado && !semReducao) deslocamento -= 3;

    // ataques
    const ataqueGeral = somar('ataque');
    const danoCorpo = somar('danoCorpo');
    const danoArco = somar('danoArco');
    const arcosSimples = tem('arcosSimples');
    const acuidade = tem('acuidade');
    const penMarcialExotica = somar('penalidadeMarcialExotica');
    const luta = pericia('luta');
    const pontaria = pericia('pontaria');
    const ataques = eq.itens.filter((i) => i.categoria === 'arma' && i.dados && i.dados.dano).map((i) => {
      const w = i.dados;
      const props = w.propriedades || [];
      const distancia = w.proposito === 'distancia';
      const arremesso = props.includes('arremesso');
      let atrAtaque = distancia ? 'des' : 'for';
      let atrDano = distancia ? (arremesso || props.includes('somaFor') ? 'for' : null) : 'for';
      const podeDes = !distancia && (props.includes('ligeira') || (acuidade && (w.empunhadura === 'leve' || props.includes('agil'))));
      if (podeDes && atributos.des > atributos.for) { atrAtaque = 'des'; if (acuidade && (w.empunhadura === 'leve' || props.includes('agil'))) atrDano = 'des'; }
      const pericia_ = distancia ? pontaria : luta;
      let teste = pericia_.total - atributos[pericia_.atributo] + atributos[atrAtaque];
      const notas = [];
      teste += ataqueGeral;
      const proficiente = w.proficiencia === 'simples' || w.proficiencia === 'natural' || prof.has(w.proficiencia) || prof.has(w.id) || (arcosSimples && i.dados.arco) || (w.proficiencia === 'exotica' && false);
      if (!proficiente) { teste -= 5; notas.push('não proficiente –5'); }
      if (penMarcialExotica && (w.proficiencia === 'marcial' || w.proficiencia === 'exotica') && !(arcosSimples && w.arco)) { teste += penMarcialExotica; notas.push('Primitivo –5'); }
      if (props.includes('desbalanceada')) { teste -= 2; notas.push('desbalanceada –2'); }
      let danoBonus = atrDano ? atributos[atrDano] : 0;
      if (!distancia) danoBonus += danoCorpo;
      if (w.arco) danoBonus += danoArco;
      efeitos.filter((e) => e.t === 'armaBonus' && e.arma === w.id).forEach((e) => { teste += e.ataque || 0; danoBonus += e.dano || 0; });
      const dano = w.dano + (danoBonus ? (danoBonus > 0 ? '+' : '') + danoBonus : '');
      if (props.includes('arremessavel')) notas.push(`arremesso: Pontaria ${sinal(pontaria.total - atributos[pontaria.atributo] + atributos.des + ataqueGeral)}`);
      return {
        nome: i.nome, teste, testeTexto: sinal(teste), dano, critico: w.critico || 'x2', alcance: w.alcance || (i.natural ? '—' : '—'),
        tipo: w.tipo || '', espacos: i.espacosUn, notas, distancia,
      };
    });

    // magias
    const magiasConhecidas = [];
    const cdBase = 10 + Math.floor(nivel / 2);
    const cdArcana = somar('cdArcana');
    const listaClasse = listaDeMagiasDaClasse(estado, classe);
    const tradicao = fontes.find((f) => f.tipo === 'tradicao');
    if (classe && classe.magias) {
      const qtd = classe.magias.iniciais + (tradicao && tradicao.tradicao.magiasExtras ? tradicao.tradicao.magiasExtras : 0);
      const escolhidas = (estado.magias || []).filter((id) => d.magias[id]);
      escolhidas.forEach((id) => {
        const m = d.magias[id];
        const atr = atrMagia;
        magiasConhecidas.push({ id, nome: m.nome, circulo: m.circulo || 1, custo: CUSTO_CIRCULO[m.circulo || 1], atributo: atr, cd: cdBase + atributos[atr] + (classe.magias.tipo === 'arcana' ? cdArcana : 0), de: classe.nome, magia: m });
        if (listaClasse && !listaClasse.ids.includes(id)) avisos.push(`${m.nome} não está na lista de magias de 1º círculo de ${listaClasse.nome}.`);
      });
      // Tradição Elemental: não aprende magias de dano dos outros tipos (LB p. 55)
      const elemento = tradicao && tradicao.tradicao.id === 'elemental' ? E['tradicao:elemento'] : null;
      if (elemento) escolhidas.forEach((id) => {
        const te = tiposElementais(d.magias[id]);
        const outros = te.tipos.filter((t) => t !== elemento);
        if (outros.length && !te.escolhaLivre) avisos.push(`${d.magias[id].nome} causa dano de ${outros.join(' e ')}; a Tradição Elemental (${elemento}) não aprende essa magia (LB p. 55).`);
      });
      if (escolhidas.length < qtd) pendencias.push({ passo: 'magias', texto: `Escolha ${qtd - escolhidas.length} magia(s) de 1º círculo` });
      if (escolhidas.length > qtd) avisos.push(`Você escolheu ${escolhidas.length} magias, mas começa com ${qtd}.`);
    }
    efeitos.filter((e) => e.t === 'magia').forEach((e) => {
      const m = d.magias[e.id];
      if (!m) return;
      if (magiasConhecidas.find((x) => x.id === e.id)) avisos.push(`${m.nome} já vem de ${e.fonte.nome}; troque essa escolha de magia de classe.`);
      const arcanaFonte = /arcana/.test((e.fonte.escolhas.find((x) => x.tipo === 'magia') || {}).tipoMagia || '') || e.fonte.chave.startsWith('mutacao');
      magiasConhecidas.push({ id: e.id, nome: m.nome, circulo: m.circulo || 1, custo: CUSTO_CIRCULO[m.circulo || 1], atributo: e.atr, cd: cdBase + atributos[e.atr] + (arcanaFonte ? cdArcana : 0), de: e.fonte.nome, magia: m });
    });
    const cdVontade = efeitos.find((e) => e.t === 'cdVontadeAtr');

    // poderes escolhidos: pré-requisitos
    const poderes = fontes.filter((f) => f.tipo === 'poder');
    const fParcial = { atributos, treinadas, nivel, classe, prof, conjurador, circuloMax, poderesIds: poderes.map((p) => p.poder.id) };
    poderes.forEach((p) => {
      const r = avaliarPreRequisito(p.poder.preRequisito, fParcial, p.poder.id);
      p.preReq = r;
      if (r.ok === false) avisos.push(`${p.poder.nome}: pré-requisito não cumprido (${r.faltas.join('; ')}).`);
      if (p.poder.parametro && !p.param) pendencias.push({ passo: 'poderes', texto: `${p.poder.nome}: escolha ${p.poder.parametro.rotulo.toLowerCase()}` });
    });
    const repetidosPoder = poderes.map((p) => p.poder.id + '|' + (p.param || '')).filter((x, i, a) => a.indexOf(x) !== i);
    repetidosPoder.forEach((x) => avisos.push(`O poder ${d.poderesPorId[x.split('|')[0]].nome} foi escolhido duas vezes.`));

    // pendências de escolhas
    fontes.forEach((f) => f.escolhas.forEach((e) => {
      const v = E[e.chave];
      const passo = f.tipo === 'origem' ? 'origem' : f.tipo.startsWith('habilidade-raca') || f.tipo === 'raca' || f.tipo === 'mutacao' ? 'raca' : f.tipo === 'classe' || f.tipo === 'tradicao' ? 'classe' : 'poderes';
      const faltando = () => pendencias.push({ passo: e.tipo === 'poder' ? 'poderes' : e.tipo === 'versatil' ? 'pericias' : e.tipo === 'especialista' ? 'pericias' : e.tipo === 'itemLivre' ? 'equipamento' : e.tipo === 'origemExtra' ? 'origem' : passo, texto: e.rotulo || (e.tipo === 'origemExtra' ? 'Longa Infância: escolha a segunda origem' : f.nome) });
      if (e.tipo === 'atributos') { if (!v || v.length < e.quantidade) faltando(); }
      else if (e.tipo === 'pericias') { if (!v || v.length < e.quantidade) faltando(); }
      else if (e.tipo === 'mutacoes') { if (!v || v.length < e.quantidade) faltando(); }
      else if (e.tipo === 'versatil') { if (!v || (v.pericias || []).length + (v.poder && v.poder.id ? 1 : 0) < 2) pendencias.push({ passo: 'pericias', texto: 'Versátil: duas perícias (ou uma perícia e um poder geral)' }); }
      else if (e.tipo === 'especialista') { const q = Math.max(0, atributos.int); if (q > 0 && (!v || v.length < q)) faltando(); }
      else if (e.tipo === 'itemLivre') { if (!v || !(v.texto || v.ref)) faltando(); }
      else if (e.tipo === 'magia') { if (!v || !v.id) faltando(); }
      else if (e.tipo === 'poder') { if (!v || !v.id) faltando(); }
      else if (v == null || v === '') faltando();
    }));

    // perícias de classe e de Int
    let qtdInt = 0;
    if (classe) {
      classe.ou.forEach((par, i) => { if (!E['classe:ou' + i]) pendencias.push({ passo: 'pericias', texto: par.map(nomePericia).join(' ou ') }); });
      const esc = (E['classe:pericias'] || []).length;
      if (esc < classe.quantidade) pendencias.push({ passo: 'pericias', texto: `Escolha ${classe.quantidade - esc} perícia(s) de classe` });
      if (esc > classe.quantidade) avisos.push(`Você marcou ${esc} perícias de classe, mas a classe dá ${classe.quantidade}.`);
      qtdInt = Math.max(0, atributos.int);
      const ei = (E['int:pericias'] || []).length;
      if (ei < qtdInt) pendencias.push({ passo: 'pericias', texto: `Escolha ${qtdInt - ei} perícia(s) por Inteligência` });
      if (ei > qtdInt) avisos.push(`Você marcou ${ei} perícias por Inteligência, mas sua Int é ${atributos.int}.`);
    }

    // atributos
    if (estado.atributos.metodo === 'pontos') {
      if (gastos > PONTOS_TOTAL) avisos.push(`Você gastou ${gastos} pontos de atributo; o limite é ${PONTOS_TOTAL}.`);
      if (gastos < PONTOS_TOTAL) pendencias.push({ passo: 'atributos', texto: `Sobram ${PONTOS_TOTAL - gastos} pontos de atributo` });
    } else if (estado.atributos.metodo === 'rolagem') {
      const r = estado.atributos;
      if (r.rolagens.filter((n) => n != null).length < 6) pendencias.push({ passo: 'atributos', texto: 'Role os seis valores' });
      else if (r.rolagens.reduce((s, n) => s + (n == null ? 0 : converterRolagem(n)), 0) < 6) pendencias.push({ passo: 'atributos', texto: 'Os atributos rolados somam menos de 6: role de novo o menor valor (LB p. 15)' });
      else if (ATRS.some((k) => r.atribuicao[k] == null)) pendencias.push({ passo: 'atributos', texto: 'Distribua os valores rolados' });
    }
    if (!raca) pendencias.push({ passo: 'raca', texto: 'Escolha a raça' });
    if (!classe) pendencias.push({ passo: 'classe', texto: 'Escolha a classe' });
    if (!estado.origem) pendencias.push({ passo: 'origem', texto: 'Escolha a origem' });

    // equipamento: pendências
    const eqE = estado.equipamento;
    if (classe) {
      if (!eqE.armaSimples) pendencias.push({ passo: 'equipamento', texto: 'Escolha uma arma simples' });
      if (prof.has('marcial') && !eqE.armaMarcial) pendencias.push({ passo: 'equipamento', texto: 'Escolha uma arma marcial' });
      if (!classe.semArmadura && !eqE.armadura) pendencias.push({ passo: 'equipamento', texto: 'Escolha a armadura inicial' });
      if (eqE.dinheiroInicial == null || eqE.dinheiroInicial === '') pendencias.push({ passo: 'equipamento', texto: 'Role ou anote os 4d6 PP iniciais' });
    }
    const origem = d.origensPorId[estado.origem];
    if (origem) origem.itens.forEach((it, i) => {
      const v = eqE.origem[i];
      if (it.escolha && !v) pendencias.push({ passo: 'equipamento', texto: it.rotulo });
      if (it.alternativa && v == null) pendencias.push({ passo: 'equipamento', texto: it.rotulo });
      if (it.livre && !(v && (v.texto || v.ref))) pendencias.push({ passo: 'equipamento', texto: it.rotulo });
      if (it.dinheiro && (v == null || v === '')) pendencias.push({ passo: 'equipamento', texto: `Role ${it.dinheiro} PP da origem` });
    });
    if (eq.dinheiro < 0) avisos.push(`As compras custam mais do que você tem (faltam ${dec(-eq.dinheiro)} PP).`);

    // notas de regra das escolhas
    if (classe && classe.nota) avisos.push(classe.nota);
    if (origem && origem.nota) avisos.push(origem.nota);
    if (raca && raca.id === 'elfo' && classe && classe.id === 'mago') avisos.push('Elfo mago: Magia Antiga troca Int por Sab nas magias arcanas; o app soma Sab (e não Int) nos PM. Confira com o mestre.');

    // habilidades para a ficha
    const habilidades = fontes.filter((f) => !f.oculta && ['habilidade-raca', 'mutacao', 'habilidade-classe', 'santo', 'tradicao', 'origem', 'poder'].includes(f.tipo));
    const rdFonte = fontes.find((f) => f.rd);
    const rd = rdFonte ? Math.max(0, Math.min(atributos[rdFonte.rd], nivel)) : 0;
    const sentidos = [...new Set(efeitos.filter((e) => e.t === 'sentido').map((e) => e.v))];
    const tamanho = (efeitos.find((e) => e.t === 'tamanho') || {}).v || 'Médio';

    return {
      nivel, base, atributos, atrDetalhe, pontosGastos: gastos, pontosTotal: PONTOS_TOTAL,
      raca, classe, origem, origem2: fontes.find((f) => f.chave === 'origem2') || null, santo: santo ? santo.santo : null, tradicao: tradicao ? tradicao.tradicao : null,
      fontes, efeitos, treinadas, pericias: linhasPericia, pericia,
      pv, pvDet, pm, pmDet, limitePM: nivel, defesa, deslocamento, tamanho, sentidos, rd,
      prof, proficiencias: [...prof].map((p) => PROFICIENCIAS[p] || (d.catalogo[p] || {}).nome || p),
      ataques, magias: magiasConhecidas, atrMagia, cdBase, cdVontade, conjurador,
      habilidades, poderes, equipamento: eq, carga, limiteCarga, sobrecarregado, limiteVestidos,
      qtdInt, avisos, pendencias,
    };
  }

  /** Lista (ids) das magias de 1º círculo que a classe pode aprender. */
  function listaDeMagiasDaClasse(estado, classe) {
    const d = D();
    if (!classe || !classe.magias) return null;
    let listaId = classe.magias.lista;
    let nome = classe.nome;
    if (listaId === 'santo') { listaId = estado.escolhas['classe:santo']; nome = (d.santosPorId[listaId] || {}).nome; }
    if (listaId === 'tradicao') { listaId = estado.escolhas['classe:tradicao']; nome = (d.tradicoesPorId[listaId] || {}).nome; }
    const lista = d.listas[listaId];
    if (!lista) return null;
    const ids = magiasDoCirculo(lista, 1, estado.fontes.db);
    return { id: listaId, nome, ids };
  }

  /** Magias de um círculo numa lista. Usa o círculo do cabeçalho da magia quando a lista diverge (erratas do livro). */
  function magiasDoCirculo(lista, circulo, comDB) {
    const d = D();
    const todas = Object.entries(lista.circulos).flatMap(([c, ids]) => ids.map((id) => ({ id, c: Number(c) })));
    return todas.filter(({ id, c }) => {
      const m = d.magias[id];
      if (!m) return false;
      if (!comDB && m.fonte === 'DB') return false;
      return (m.circulo || c) === circulo;
    }).map((x) => x.id);
  }

  /** Tipos de dano elemental que uma magia causa (tradição Elemental, LB p. 55). */
  function tiposElementais(m) {
    const txt = (m.descricao || '') + ' ' + (m.aprimoramentos || []).map((a) => a.texto).join(' ');
    const achados = new Set();
    let escolhaLivre = /(ácido|eletricidade|fogo|frio)[^.]{0,40}\bà sua escolha|à sua escolha[^.]{0,60}(ácido|eletricidade|fogo|frio)/.test(txt);
    // "dano de ácido, eletricidade, fogo ou frio": quem lança escolhe o tipo
    for (const x of txt.matchAll(/dano (?:de )?((?:ácido|eletricidade|fogo|frio)(?:(?:, | ou | e )(?:ácido|eletricidade|fogo|frio))*)/g)) {
      const tipos = x[1].split(/, | ou | e /);
      tipos.forEach((t) => achados.add(t));
      if (tipos.length > 1 && / ou /.test(x[1])) escolhaLivre = true;
    }
    return { tipos: [...achados], escolhaLivre };
  }

  G.regras = {
    ATRS, NOME_ATR, ABREV, CUSTO_PONTOS, PONTOS_TOTAL, CUSTO_CIRCULO, OFICIOS, PROFICIENCIAS,
    converterRolagem, pontosGastos, atributosBase, treinoBonus, sinal, rolar,
    estadoNovo, calcular, coletarFontes, avaliarPreRequisito, listaDeMagiasDaClasse, magiasDoCirculo, tiposElementais, nomePericia, rotuloParametro,
  };
})(typeof window !== 'undefined' ? window : globalThis);
