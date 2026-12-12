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
  // Tabela 1-1 (LB p. 15)
  const CUSTO_PONTOS = { '-1': -1, 0: 0, 1: 1, 2: 2, 3: 4, 4: 7 };
  const PONTOS_TOTAL = 10;
  const converterRolagem = (n) => (n <= 7 ? -2 : n <= 9 ? -1 : n <= 11 ? 0 : n <= 13 ? 1 : n <= 15 ? 2 : n <= 17 ? 3 : 4);
  // custo por círculo (LB p. 129)
  const CUSTO_CIRCULO = { 1: 1, 2: 3, 3: 6, 4: 10, 5: 15 };
  const OFICIOS = ['alquimista', 'armeiro', 'artesão', 'alfaiate', 'cozinheiro', 'escriba', 'marinheiro', 'ourives', 'pedreiro', 'fazendeiro', 'pescador', 'estalajadeiro', 'pintor'];
  const PROFICIENCIAS = { marcial: 'Armas marciais', exotica: 'Armas exóticas', pesada: 'Armaduras pesadas', escudo: 'Escudos' };
  const NIVEL_MAX = 20;

  const dec = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
  const treinoBonus = (nivel) => (nivel >= 15 ? 6 : nivel >= 7 ? 4 : 2); // LB p. 75
  const sinal = (n) => (n >= 0 ? '+' + n : '–' + Math.abs(n));
  const rolar = (expr) => {
    const m = /^(\d+)d(\d+)$/.exec(expr);
    let t = 0;
    for (let i = 0; i < Number(m[1]); i++) t += 1 + Math.floor(Math.random() * Number(m[2]));
    return t;
  };
  // Patamares (LB p. 25)
  const patamar = (n) => (n <= 4 ? 'Iniciante' : n <= 10 ? 'Veterano' : n <= 16 ? 'Campeão' : 'Lenda');
  const nivelDe = (estado) => Math.max(1, Math.min(NIVEL_MAX, Math.round(Number(estado.nivel) || 1)));
  /** Maior círculo de magia que a classe lança no nível n (0 se não lança). */
  const circuloNoNivel = (classe, n) => (classe && classe.magias ? classe.magias.circulos.filter((k) => k <= n).length : 0);
  /** Magias que a classe conhece no nível n: as iniciais mais uma por nível (ou por nível par). */
  const magiasDaClasseNoNivel = (classe, n) => (classe && classe.magias ? classe.magias.iniciais + (classe.magias.aprende === 'par' ? Math.floor(n / 2) : n - 1) : 0);
  const chaveVaga = (k) => `nivel.${k}:poder`;

  /**
   * Classe de cada nível (multiclasse, LB p. 25). O 1º nível é sempre da classe principal
   * (estado.classe); os outros seguem estado.classeNoNivel[k] quando ele aponta outra classe.
   * porNivel[k] = classe do k-ésimo nível; nivelNaClasse[k] = nível nessa classe ao chegar ao nível k;
   * niveis[id] = nível de classe atual. Nível de personagem é a soma dos níveis de classe.
   */
  function progressao(estado) {
    const d = D();
    const n = nivelDe(estado);
    const principal = d.classesPorId[estado.classe] ? estado.classe : null;
    const trocas = estado.classeNoNivel || {};
    const porNivel = [null];
    const nivelNaClasse = [0];
    const niveis = {};
    for (let k = 1; k <= n; k++) {
      const t = k > 1 && principal ? trocas[k] : null;
      const c = principal ? (t && d.classesPorId[t] ? t : principal) : null;
      porNivel.push(c);
      if (c) niveis[c] = (niveis[c] || 0) + 1;
      nivelNaClasse.push(c ? niveis[c] : 0);
    }
    const ordem = [...new Set(porNivel.filter(Boolean))];
    const noNivel = (cid, k) => { let t = 0; for (let j = 1; j <= Math.min(k, n); j++) if (porNivel[j] === cid) t++; return t; };
    return { n, principal, porNivel, nivelNaClasse, niveis, ordem, multiclasse: ordem.length > 1, noNivel };
  }
  /** Vagas de poder por nível: só a partir do 2º nível na classe daquele nível (LB p. 24). O 1º nível de uma classe nova dá as habilidades de 1º nível dela. */
  const vagasDaProgressao = (prog) => { const v = []; for (let k = 2; k <= prog.n; k++) if (prog.nivelNaClasse[k] >= 2) v.push(k); return v; };
  /** Magias escolhidas para uma classe: a principal guarda em estado.magias, as outras em estado.magiasDe[id]. */
  const magiasEscolhidasDe = (estado, cid) => (cid === estado.classe ? estado.magias || [] : ((estado.magiasDe || {})[cid] || []));

  function estadoNovo() {
    return {
      versao: 1,
      nivel: 1,
      fontes: { db: true },
      atributos: { metodo: 'pontos', base: { for: 0, des: 0, con: 0, int: 0, sab: 0, car: 0 }, rolagens: [], atribuicao: {} },
      raca: null, classe: null, origem: null,
      classeNoNivel: {},
      escolhas: {},
      equipamento: { armaSimples: null, armaMarcial: null, armadura: null, dinheiroInicial: null, origem: {}, compras: [], emUso: {}, extras: [], possuidos: [] },
      magias: [],
      magiasDe: {},
      // ataques montados no passo Ataques e as linhas de ataque da ficha (null = escolha automática)
      ataquesManuais: [],
      ataquesNaFicha: null,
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

  /** Efeitos que o parâmetro de um poder acrescenta (perícia, arma, atributo...). */
  function efeitosDoParametro(id, param) {
    switch (id) {
      case 'treinamento-em-pericia': return [{ t: 'treino', p: param, escolhida: true }];
      case 'proficiencia': return [{ t: 'proficiencia', v: param }];
      case 'foco-em-arma': return [{ t: 'armaBonus', arma: param, ataque: 2, dano: 0 }];
      case 'aumento-de-atributo': return ATRS.includes(param) ? [{ t: 'atr', a: param, v: 1 }] : [];
      case 'especializacao-em-arma': return [{ t: 'armaBonus', arma: param, ataque: 0, dano: 2, especializacao: true }];
      case 'mestre-em-arma': return [{ t: 'armaPasso', arma: param, v: 1 }];
      case 'especialista-em-armadura': return [{ t: 'defesa', v: 1, armadura: param, especialista: true }, { t: 'rd', v: 1, armadura: param, especialista: true }];
      case 'truque-magico': return [{ t: 'magia', id: param, atr: 'int' }];
      // Animais Totêmicos (LB p. 28): a magia do animal, atributo-chave Sabedoria
      case 'totem-espiritual': { const t = D().totens[param]; return t ? [{ t: 'magia', id: t.magia, atr: 'sab', nota: t.nota }] : []; }
      // Foco em Magia (LB p. 93): –1 PM na magia escolhida, cumulativo com outras reduções
      case 'foco-em-magia': return param ? [{ t: 'custoMagias', v: 1, magia: param, cumulativo: true }] : [];
      case 'educacao-privilegiada': return (Array.isArray(param) ? param : []).filter(Boolean).map((p) => ({ t: 'treino', p, escolhida: true }));
      default: return [];
    }
  }
  const parametroCompleto = (p, param) => {
    if (!p.parametro) return true;
    if (p.parametro.quantidade) return Array.isArray(param) && param.filter(Boolean).length >= p.parametro.quantidade;
    return param != null && param !== '';
  };

  function coletarFontes(estado) {
    const d = D();
    const E = estado.escolhas;
    const fontes = [];
    const add = (f) => { fontes.push({ efeitos: [], escolhas: [], ...f }); return f; };
    const comChave = (prefixo, escolhas) => (escolhas || []).map((e) => ({ ...e, chave: ch(prefixo, e.id) }));

    const raca = d.racasPorId[estado.raca];
    const prog = progressao(estado);
    const classe = d.classesPorId[prog.principal];
    // uma vaga de poder por nível, do 2º nível na classe em diante (LB p. 24)
    const vagas = vagasDaProgressao(prog);

    if (raca) {
      add({ chave: 'raca', tipo: 'raca', nome: raca.nome, efeitos: raca.efeitos, escolhas: comChave('raca', raca.escolhas) });
      raca.habilidades.forEach((h) => add({
        chave: 'raca.' + h.id, tipo: 'habilidade-raca', nome: h.nome, pagina: h.pagina, livro: raca.fonte, resumo: h.resumo, texto: h.texto,
        efeitos: h.efeitos || [], escolhas: comChave('raca.' + h.id, h.escolhas), rd: h.rd,
      }));
      if (raca.mutacoes) {
        // as quatro iniciais e as que trocam um poder de classe (LB p. 23)
        const sel = (E['raca.mutacoes:mutacoes'] || []).map((id) => ({ id, k: null }));
        vagas.forEach((k) => { const v = E[chaveVaga(k)]; if (v && v.fonte === 'mutacao' && v.id) sel.push({ id: v.id, k }); });
        const vistas = new Set();
        sel.forEach(({ id, k }) => {
          const m = raca.mutacoes.find((x) => x.id === id);
          if (!m || vistas.has(id)) return;
          vistas.add(id);
          add({ chave: 'mutacao.' + m.id, tipo: 'mutacao', nome: m.nome, pagina: raca.pagina, livro: 'LB', resumo: m.resumo, texto: m.texto, efeitos: m.efeitos || [], escolhas: comChave('mutacao.' + m.id, m.escolhas), arma: m.arma, nivelVaga: k });
        });
      }
    }

    // classes: cada uma com as habilidades do seu nível de classe (multiclasse, LB p. 25).
    // As escolhas de classe usam 'classe:<id da escolha>'; nenhuma escolha se repete entre classes.
    let tradicaoFonte = null;
    const chavesUsadas = new Set();
    prog.ordem.forEach((cid) => {
      const c = d.classesPorId[cid];
      const nc = prog.niveis[cid];
      const circulo = circuloNoNivel(c, nc);
      add({ chave: cid === prog.principal ? 'classe' : 'classe@' + cid, tipo: 'classe', nome: c.nome, efeitos: c.efeitos, escolhas: comChave('classe', c.escolhas), classeId: cid, nivelClasse: nc });
      const santoEscolhido = cid === 'clerigo' ? d.santosPorId[E['classe:santo']] : null;
      const val = (x) => (typeof x === 'function' ? x(nc, E, circulo) : x);
      c.habilidades.filter((h) => h.desde <= nc && !h.poder).forEach((h) => {
        // a mesma habilidade em duas classes (Evasão do bucaneiro e do ladino) ganha chave própria
        let chaveH = 'classe.' + h.id;
        if (chavesUsadas.has(chaveH)) chaveH = 'classe.' + cid + '.' + h.id;
        chavesUsadas.add(chaveH);
        add({
          chave: chaveH, tipo: 'habilidade-classe', nome: h.nome.replace('<Santo>', santoEscolhido ? santoEscolhido.nome : 'um Santo'), desde: h.desde, pagina: h.pagina, livro: 'LB',
          resumo: val(h.resumo), texto: h.texto, efeitos: val(h.efeitos) || [], escolhas: comChave(chaveH, val(h.escolhas)), item: val(h.item) || null,
          classeId: cid, habId: h.id, nivelClasse: nc, nivelGanho: prog.porNivel.findIndex((x, k) => x === cid && prog.nivelNaClasse[k] === h.desde),
        });
      });
      if (cid === 'clerigo' && santoEscolhido) {
        const s = santoEscolhido;
        add({ chave: 'santo', tipo: 'santo', nome: s.nome, pagina: s.pagina, livro: s.fonte, resumo: s.resumo, texto: s.poderConcedido, efeitos: s.efeitos, santo: s, classeId: cid });
      }
      if (cid === 'mago') {
        const t = d.tradicoesPorId[E['classe:tradicao']];
        if (t) tradicaoFonte = add({ chave: 'tradicao', tipo: 'tradicao', nome: t.nome, pagina: t.pagina, livro: t.fonte, resumo: 'Segredo básico: ' + t.resumo, texto: t.segredoBasico, escolhas: comChave('tradicao', t.escolhas), tradicao: t, classeId: cid });
      }
    });

    const origem = d.origensPorId[estado.origem];
    if (origem) add({ chave: 'origem', tipo: 'origem', nome: origem.nome, pagina: origem.pagina, livro: 'LB', resumo: origem.resumo, texto: origem.beneficio, efeitos: origem.efeitos, escolhas: comChave('origem', origem.escolhas), origem: true });
    const o2 = raca && raca.id === 'meio-elfo' ? d.origensPorId[E['raca.longa-infancia:origem']] : null;
    // Longa Infância pode repetir a origem principal: o livro não proíbe (LB p. 22). A cópia repetida é a mesma
    // habilidade, então os bônus fixos não acumulam (LB p. 183); valem só as escolhas dela, que não podem
    // repetir as da primeira cópia (outro poder, outra magia, outro atributo, outro Ofício).
    const repetida = !!(o2 && origem && o2.id === origem.id);
    if (o2 && !repetida) add({ chave: 'origem2', tipo: 'origem', nome: o2.nome + ' (Longa Infância)', pagina: o2.pagina, livro: 'LB', resumo: o2.resumo, texto: o2.beneficio, efeitos: o2.efeitos, escolhas: comChave('origem2', o2.escolhas), origem: true });
    if (repetida) {
      // escolha de opção que só serve a um item (o animal do Amigo dos Animais) não vale: a segunda origem não dá itens
      const soDeItem = (e) => e.tipo === 'opcao' && (o2.itens || []).some((it) => it.deEscolha === e.id);
      const escolhas2 = comChave('origem2', o2.escolhas).filter((e) => !soDeItem(e)).map((e) => {
        const primeira = E[ch('origem', e.id)];
        const rotulo = (e.rotulo || o2.nome) + ', 2ª vez (Longa Infância)';
        if (e.tipo === 'atributos') return { ...e, rotulo, excluir: (e.excluir || []).concat(primeira || []), motivoExcluir: 'já na 1ª vez' };
        if (e.tipo === 'magia') return { ...e, rotulo, excluirMagias: primeira && primeira.id ? [primeira.id] : [] };
        return { ...e, rotulo };
      });
      const nota = 'Origem repetida pela Longa Infância: os bônus fixos já contam pela primeira vez e não acumulam (LB p. 183); valem só as escolhas desta segunda vez.';
      add({ chave: 'origem2', tipo: 'origem', nome: o2.nome + ' (Longa Infância)', pagina: o2.pagina, livro: 'LB', resumo: escolhas2.length ? 'repetida: só as escolhas desta vez contam (LB p. 183)' : 'repetida: não acrescenta nada (LB p. 183)', texto: o2.beneficio + '\n\n' + nota, efeitos: [], escolhas: escolhas2, origem: true, repetida: true });
    }

    // escolhas que viram efeitos ou novas fontes
    const poderesEscolhidos = [];
    const expandir = (f) => {
      f.escolhas.forEach((e) => {
        const v = E[e.chave];
        if (v == null) return;
        if (e.tipo === 'atributos') [...new Set(v || [])].slice(0, e.quantidade).filter((a) => !(e.excluir || []).includes(a)).forEach((a) => f.efeitos = f.efeitos.concat({ t: 'atr', a, v: e.valor }));
        else if (e.tipo === 'pericias') (v || []).slice(0, e.quantidade).forEach((p) => f.efeitos = f.efeitos.concat({ t: 'treino', p }));
        else if (e.tipo === 'oficio' && v) f.efeitos = f.efeitos.concat({ t: 'treino', p: 'oficio:' + v });
        // proficiências concedidas pelo mestre (Amnésico): grupos (marcial, pesada...) ou ids de arma
        else if (e.tipo === 'proficiencias') [...new Set(v || [])].forEach((p) => f.efeitos = f.efeitos.concat({ t: 'proficiencia', v: p, doMestre: true }));
        else if (e.tipo === 'magia' && v && v.id && !(e.excluirMagias || []).includes(v.id)) f.efeitos = f.efeitos.concat({ t: 'magia', id: v.id, atr: v.atr || (e.atributos || ['car'])[0] });
        else if (e.tipo === 'poder' && v && v.id) poderesEscolhidos.push({ chave: e.chave, id: v.id, param: v.param, de: f.nome });
        else if (e.tipo === 'versatil') {
          (v.pericias || []).forEach((p) => f.efeitos = f.efeitos.concat({ t: 'treino', p, escolhida: true }));
          if (v.poder && v.poder.id) poderesEscolhidos.push({ chave: e.chave + '.poder', id: v.poder.id, param: v.poder.param, de: f.nome });
        }
      });
    };
    fontes.forEach(expandir);
    vagas.forEach((k) => {
      const v = E[chaveVaga(k)];
      // o poder de classe é da classe daquele nível
      if (v && v.id && v.fonte !== 'mutacao') poderesEscolhidos.push({ chave: chaveVaga(k), id: v.id, param: v.param, de: `${k}º nível`, nivelVaga: k, deClasse: v.fonte === 'classe' ? prog.porNivel[k] : null });
    });

    poderesEscolhidos.forEach((pe) => {
      const cp = pe.deClasse ? d.classesPorId[pe.deClasse] : null;
      const p = cp ? cp.poderesClassePorId[pe.id] : d.poderesPorId[pe.id];
      if (!p) return;
      let efeitos = p.efeitos.slice();
      let nome = p.nome;
      let texto = p.texto;
      const temParam = p.parametro && (Array.isArray(pe.param) ? pe.param.some(Boolean) : pe.param != null && pe.param !== '');
      if (temParam) {
        efeitos = efeitos.concat(efeitosDoParametro(pe.id, pe.param));
        nome += ' (' + rotuloParametro(p.parametro.tipo, pe.param) + ')';
      }
      // segredos da tradição: o texto vem da tradição escolhida (LB p. 54–57)
      if (tradicaoFonte && pe.id === 'segredo-aprimorado') { nome = 'Segredo aprimorado (' + tradicaoFonte.tradicao.nome.replace('Tradição ', '') + ')'; texto = tradicaoFonte.tradicao.segredoAprimorado; }
      if (tradicaoFonte && pe.id === 'segredo-superior') { nome = 'Segredo superior (' + tradicaoFonte.tradicao.nome.replace('Tradição ', '') + ')'; texto = tradicaoFonte.tradicao.segredoSuperior; }
      add({ chave: 'poder.' + pe.chave, tipo: 'poder', nome, pagina: p.pagina, livro: 'LB', resumo: null, texto, efeitos, poder: p, param: pe.param, de: pe.de, escolhaChave: pe.chave, nivelVaga: pe.nivelVaga || null, classeId: cp ? cp.id : null });
    });

    // perícias de classe (só da classe do 1º nível: multiclasse não dá perícias nem proficiências, LB p. 25) e de Inteligência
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
    if (tipo === 'arma' || tipo === 'armadura') return (d.catalogo[v] || {}).nome || v;
    if (tipo === 'magia' || tipo === 'magiaArcana1') return (d.magias[v] || {}).nome || v;
    if (tipo === 'atributo') return NOME_ATR[v] || v;
    if (tipo === 'totem') return (d.totens[v] || {}).nome || v;
    if (tipo === 'periciasClasse') return (Array.isArray(v) ? v : [v]).filter(Boolean).map(nomePericia).join(' e ');
    return v;
  }
  function nomePericia(id) {
    const [base, esp] = id.split(':');
    const p = D().periciasPorId[base];
    return (p ? p.nome : base) + (esp ? ' (' + esp + ')' : '');
  }

  // ---------- equipamento ----------
  /** Dinheiro inicial do personagem: 4d6 no 1º nível, Tabela 3-1 acima dele (LB p. 96). */
  function dinheiroInicialDoNivel(nivel) { return nivel > 1 ? D().dinheiroPorNivel[nivel] : null; }
  /** Aristocrata: 300 PP × o nível para o qual subiu, a cada nível (LB p. 64). */
  const dinheiroAristocrata = (nivel) => { let t = 0; for (let k = 2; k <= nivel; k++) t += 300 * k; return t; };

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

    const partesDinheiro = [];
    let dinheiro = 0;
    if (ctx.nivel > 1) { dinheiro = dinheiroInicialDoNivel(ctx.nivel); partesDinheiro.push({ de: `Dinheiro inicial do ${ctx.nivel}º nível`, v: dinheiro }); }
    else { dinheiro = Number(eq.dinheiroInicial) || 0; partesDinheiro.push({ de: 'Dinheiro inicial (4d6)', v: dinheiro }); }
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
        else if (it.dinheiro) { const v = Number(esc) || 0; dinheiro += v; partesDinheiro.push({ de: `Origem ${origem.nome} (${it.dinheiro})`, v }); }
      });
      if (origem.id === 'aristocrata' && ctx.nivel > 1) { const v = dinheiroAristocrata(ctx.nivel); dinheiro += v; partesDinheiro.push({ de: `Aristocrata (300 PP × nível, do 2º ao ${ctx.nivel}º)`, v }); }
    }
    // Espólio do nobre
    const esp = estado.escolhas['classe:espolio'];
    if ((ctx.classesIds || []).includes('nobre') && esp && (esp.texto || esp.ref)) {
      add(esp.ref ? { ...doCatalogo(esp.ref), chave: 'espolio', origem: 'Espólio', nome: d.catalogo[esp.ref].nome + (esp.texto ? ' — ' + esp.texto : '') } : { nome: esp.texto, espacosUn: Number(esp.espacos) || 0, categoria: 'item', chave: 'espolio', origem: 'Espólio' });
    }
    // armas naturais (mutação Mordida) e itens de habilidades (montaria do cavaleiro)
    ctx.fontes.filter((f) => f.arma).forEach((f) => add({ nome: f.arma.nome, espacosUn: 0, categoria: 'arma', dados: { ...f.arma, id: 'natural-' + f.chave }, chave: 'natural.' + f.chave, origem: f.nome, natural: true }));
    ctx.fontes.filter((f) => f.item).forEach((f) => add({ nome: f.item.nome, espacosUn: f.item.espacos || 0, categoria: 'item', chave: 'hab.' + f.chave, origem: f.nome }));
    // compras
    let gasto = 0;
    (eq.compras || []).forEach((c, i) => {
      const it = doCatalogo(c.ref);
      if (!it) return;
      add({ ...it, chave: 'compra.' + i, qtd: Number(c.qtd) || 1, origem: 'Comprado' });
      gasto += (it.dados.preco || 0) * (Number(c.qtd) || 1);
    });
    (eq.extras || []).forEach((x, i) => { if (x.nome) add({ nome: x.nome, espacosUn: Number(x.espacos) || 0, categoria: 'item', chave: 'extra.' + i, origem: 'Anotado à mão' }); });
    // itens que o personagem já tinha (mágicos, superiores, de Arcanium); só saem do dinheiro se marcados
    (eq.possuidos || []).forEach((p, i) => {
      const it = montarPossuido(p, i);
      if (!it) return;
      add(it);
      if (it.pagar && it.valor) gasto += it.valor;
    });

    itens.forEach((it) => {
      it.espacos = (it.espacosUn || 0) * it.qtd;
      // itens do catálogo com efeito (vestuário, esotéricos, ferramentas, mochila): LB p. 110–117
      if (!it.possuido) {
        const mec = (it.ref && d.efeitosItens[it.ref]) || null;
        it.uso = mec ? mec.uso || 'outro' : it.categoria === 'armadura' || it.categoria === 'escudo' ? 'armadura' : null;
        it.efeitosItem = mec ? (mec.efeitos || []).filter((e) => e.p !== 'param') : [];
        it.eso = mec && mec.eso ? mec.eso : null;
        it.notas = mec ? mec.notas || [] : [];
      }
      const temEfeito = (it.efeitosItem || []).length || it.eso || (it.notas || []).length;
      const usavel = it.categoria === 'armadura' || it.categoria === 'escudo' || /^elmo-/.test(it.ref || '') || (it.uso && it.uso !== 'sem' && !!temEfeito);
      it.usavel = usavel;
      if (usavel) it.emUso = it.possuido ? it.emUsoSalvo !== false : eq.emUso[it.chave] !== undefined ? !!eq.emUso[it.chave] : true;
    });
    return { itens, dinheiro: Math.round((dinheiro - gasto) * 10) / 10, gasto, dinheiroBruto: dinheiro, partesDinheiro };
  }

  // ---------- itens especiais (LB p. 122–125) e mágicos (p. 277–287) ----------
  const MORTIFICE = { arma: 'ceifadora', armadura: 'mortalha', esoterico: 'necromagico' };
  const CRIATURAS = { animal: 'animal', humanoide: 'humanoide', monstro: 'monstro', 'morto-vivo': 'morto-vivo' };
  const ALCANCES = ['Curto', 'Médio', 'Longo'];
  /** Categoria de melhorias de um item do catálogo; instrumentos musicais aceitam as de esotérico também (LB p. 114). */
  function categoriasMelhoria(base) {
    if (!base || !base.catMelhoria) return [];
    const mec = D().efeitosItens[base.id] || {};
    return mec.instrumento ? [base.catMelhoria, 'esoterico'] : [base.catMelhoria];
  }
  /** Perícia que Aprimorado e Magistral melhoram num item (a que ele já modifica), ou null. */
  function periciaDoItem(base, param) {
    const mec = (base && D().efeitosItens[base.id]) || {};
    if (mec.ferramenta) return mec.ferramenta === 'param' ? param || null : mec.ferramenta;
    return mec.pericia || null;
  }
  /**
   * Melhorias que cabem num item (Tabela 3-8, LB p. 123): para cada uma, se pode marcar e por quê não.
   * Até 4 melhorias, a de mortífice incluída (LB p. 124).
   */
  function melhoriasDoItem(p) {
    const d = D();
    const base = d.catalogo[p.ref];
    const cats = categoriasMelhoria(base);
    const marcadas = (p.melhorias || []).filter((id) => d.melhoriasPorId[id]);
    const total = marcadas.length + (p.mortifice ? 1 : 0);
    const disparo = base && base.categoria === 'arma' && base.proposito === 'distancia' && !(base.propriedades || []).some((x) => x === 'arremesso' || x === 'arremessavel') && base.id !== 'funda';
    return d.melhorias.filter((m) => !m.mortifice && m.cat.some((c) => cats.includes(c))).map((m) => {
      const on = marcadas.includes(m.id);
      let motivo = null;
      if (!on) {
        if (total >= 4) motivo = 'já tem 4 melhorias';
        else if (m.req && !marcadas.includes(m.req)) motivo = 'exige ' + d.melhoriasPorId[m.req].nome;
        else if (m.excl && marcadas.includes(m.excl)) motivo = 'não combina com ' + d.melhoriasPorId[m.excl].nome;
        else if (m.reqQualquer && !marcadas.length) motivo = 'exige outra melhoria';
        else if (m.soPesada && base.peso !== 'pesada') motivo = 'só armadura pesada';
        else if (m.soDisparo && !disparo) motivo = 'só arma de disparo';
        else if (m.soPericia && !periciaDoItem(base, p.param)) motivo = 'o item não dá bônus em perícia';
      }
      return { id: m.id, nome: m.nome, resumo: m.resumo, on, motivo, melhoria: m };
    });
  }
  /** Melhorias que dependem desta (ao desmarcar Certeira, sai Pungente). */
  function dependentesDe(id, marcadas) {
    const d = D();
    const fora = new Set([id]);
    let mudou = true;
    while (mudou) {
      mudou = false;
      marcadas.forEach((x) => {
        const m = d.melhoriasPorId[x];
        if (!m || fora.has(x)) return;
        const resta = marcadas.filter((y) => !fora.has(y));
        if ((m.req && fora.has(m.req)) || (m.reqQualquer && resta.filter((y) => y !== x).length === 0)) { fora.add(x); mudou = true; }
      });
    }
    return [...fora];
  }
  /** Preço de um item superior/de Arcanium (Tabela 3-7, LB p. 122; p. 124–125). */
  function valorSuperior(base, qtdMelhorias, mortifice, circuloArcanium) {
    const d = D();
    return (base.preco || 0) + d.precoMelhorias[Math.min(4, qtdMelhorias + (mortifice ? 1 : 0))] + (mortifice ? d.precoMortifice : 0) + (circuloArcanium ? d.precoArcanium(circuloArcanium) : 0);
  }

  /** Um item que o personagem já tinha: mágico ou mundano, este podendo ser superior e de Arcanium. */
  function montarPossuido(p, i) {
    const d = D();
    const mag = p.magico ? d.itensMagicosPorId[p.magico] : null;
    if (p.magico && !mag) return null;
    const baseRef = mag ? mag.base || null : p.ref;
    const base = baseRef ? d.catalogo[baseRef] : null;
    if (!mag && !base) return null;
    const mec = (base && d.efeitosItens[base.id]) || {};
    const cats = mag ? [] : categoriasMelhoria(base);
    const catM = base ? base.catMelhoria : null;
    const melhoriasIds = mag ? mag.melhorias || [] : (p.melhorias || []).filter((id) => d.melhoriasPorId[id] && d.melhoriasPorId[id].cat.some((c) => cats.includes(c)));
    const mortId = !mag && p.mortifice && CRIATURAS[p.mortifice] && MORTIFICE[catM] ? MORTIFICE[catM] : null;
    const arcOk = !mag && p.arcanium && ['arma', 'armadura', 'escudo', 'esoterico'].includes(catM);
    const magiaArc = arcOk && p.arcanium.magia ? d.magias[p.arcanium.magia] : null;

    let categoria = mag ? (mag.armaduraPropria ? 'armadura' : base ? base.categoria : 'item') : base.categoria;
    let dados = base ? { ...base } : mag && mag.armaduraPropria ? { id: 'magico-' + mag.id, nome: mag.nome, ...mag.armaduraPropria } : null;
    const comParam = (e) => (e.p === 'param' ? (p.param ? { ...e, p: p.param } : null) : e);
    const efeitosItem = [...(mec.efeitos || []), ...((mag && mag.efeitos) || [])].map(comParam).filter(Boolean);
    const notas = [...(mec.notas || []), ...((mag && mag.notas) || [])];
    const mods = { ataque: 0, dano: 0, margem: 0, mult: 0, alcance: 0, extra: [], notas: [] };
    const somaArma = (a) => {
      if (!a) return;
      mods.ataque += a.ataque || 0; mods.dano += a.dano || 0; mods.margem += a.margem || 0; mods.mult += a.mult || 0; mods.alcance += a.alcance || 0;
      if (a.extra) mods.extra.push(a.extra);
      if (a.danoBase) mods.danoBase = a.danoBase;
      if (a.tipo) mods.tipo = a.tipo;
      (a.notas || []).forEach((n) => mods.notas.push(n));
    };
    somaArma(mag && mag.arma);
    let armDef = (mag && mag.armadura && mag.armadura.defesa) || 0;
    let armPen = 0;
    let delicada = false;
    const eso = (mec.eso || []).map((x) => ({ ...x }));
    let periciaMais = 0;
    const nomesMelhorias = [];
    const aplicar = (m) => {
      somaArma(m.arma);
      if (m.armadura) { armDef += m.armadura.defesa || 0; armPen += m.armadura.pen || 0; if (m.armadura.delicada) delicada = true; }
      if (m.eso) eso.push({ ...m.eso, ...(mec.instrumento ? { classe: 'bardo' } : {}) });
      (m.efeitos || []).forEach((e) => efeitosItem.push(e));
      if (m.pericia) periciaMais += m.pericia;
      if (m.nota) notas.push(m.nota);
    };
    melhoriasIds.forEach((id) => { const m = d.melhoriasPorId[id]; aplicar(m); nomesMelhorias.push(m.nome.replace(/\s*\(.*\)$/, '').toLowerCase()); });
    if (mortId) { const m = d.melhoriasPorId[mortId]; aplicar(m.criaturas[p.mortifice]); nomesMelhorias.push(`${m.nome.toLowerCase()} (${p.mortifice})`); }
    if (arcOk) {
      if (catM === 'arma') somaArma({ ataque: 2, dano: 2 });
      else if (catM === 'esoterico') eso.push({ cd: 1 });
      else armDef += 2;
      notas.push(magiaArc ? `Arcanium: lança ${magiaArc.nome} pagando os PM dela (Int, Sab ou Car)` : 'Arcanium: escolha a magia contida no item');
    }
    // Aprimorado/Magistral: somam na perícia que o item já modifica; ferramenta de uso parcial vira nota
    const periciaItem = periciaDoItem(base, p.param);
    if (periciaMais && periciaItem) {
      if (mec.parcial) notas.push(`+${periciaMais} em ${nomePericia(periciaItem)} ${mec.parcial}`);
      else efeitosItem.push({ t: 'pericia', p: periciaItem, v: periciaMais });
    }
    if (dados && (categoria === 'armadura' || categoria === 'escudo')) {
      const penBase = mag && mag.armadura && mag.armadura.penalidade != null ? mag.armadura.penalidade : dados.penalidade;
      dados = { ...dados, defesa: dados.defesa + armDef, penalidade: Math.min(0, penBase + armPen), peso: (mag && mag.armadura && mag.armadura.peso) || dados.peso, delicada };
    }
    let espacosUn = mag && mag.espacos != null ? mag.espacos : base ? base.espacos || 0 : 1;
    if (melhoriasIds.includes('discreto')) espacosUn = Math.max(Math.min(espacosUn, 1), espacosUn - 1);
    let uso = mag ? mag.uso || (mag.tipo === 'arma' ? 'empunhado' : categoria === 'armadura' || categoria === 'escudo' ? 'armadura' : 'vestido') : mec.uso || (categoria === 'arma' || catM === 'esoterico' || catM === 'ferramenta' ? 'empunhado' : categoria === 'armadura' || categoria === 'escudo' ? 'armadura' : catM === 'vestuario' ? 'vestido' : 'outro');
    if (uso === 'sem' && (efeitosItem.length || notas.length)) uso = 'vestido';
    const sufixo = [arcOk ? 'de Arcanium' : '', nomesMelhorias.length && !mag ? `(${nomesMelhorias.join(', ')})` : ''].filter(Boolean).join(' ');
    const nome = mag ? mag.nome : base.nome + (sufixo ? ' ' + sufixo : '');
    let valor = null;
    let valorTexto = '';
    if (mag) { const f = d.faixaMagico[mag.poder]; valorTexto = f ? `item ${f.nome}: ${f.ate ? `${milhar(f.de)} a ${milhar(f.ate)} PP` : `mais de ${milhar(f.de)} PP`}` : ''; }
    else {
      const extra = melhoriasIds.length || mortId || arcOk;
      valor = valorSuperior(base, melhoriasIds.length, !!mortId, arcOk ? (magiaArc ? magiaArc.circulo || 1 : 1) : 0);
      valorTexto = extra ? `${milhar(valor)} PP${arcOk && !magiaArc ? ' (com magia de 1º ou 2º círculo)' : ''}` : `${milhar(valor)} PP`;
    }
    return {
      chave: 'possuido.' + i, indice: i, possuido: true, origem: 'Já tinha', nome, ref: baseRef, categoria, dados, espacosUn, qtd: 1,
      magico: mag, melhorias: melhoriasIds, mortifice: mortId ? p.mortifice : null, arcanium: arcOk ? { magia: magiaArc ? magiaArc.id : null } : null,
      uso, efeitosItem, eso: eso.length ? eso : null, mods, notas, valor, valorTexto, pagar: !!p.pagar && !mag, emUsoSalvo: p.emUso,
      param: p.param || null, parametro: mec.parametro || null, catMelhoria: mag ? null : catM,
    };
  }
  const milhar = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  /** Texto curto de um efeito de item, para a ficha. */
  function descreverEfeito(e) {
    const s = (v) => (v >= 0 ? '+' : '–') + String(Math.abs(v)).replace('.', ',');
    switch (e.t) {
      case 'atr': return `${s(e.v)} em ${NOME_ATR[e.a]}`;
      case 'pericia': return `${s(e.v)} em ${nomePericia(e.p)}`;
      case 'defesa': return `${s(e.v)} na Defesa`;
      case 'resist': return `${s(e.v)} nos testes de resistência`;
      case 'pm': return `${s(e.v)} PM`;
      case 'pv': return `${s(e.v)} PV`;
      case 'desloc': return `${s(e.v)}m de deslocamento`;
      case 'deslocArmadura': return `${s(e.v)}m de deslocamento`;
      case 'rd': return `redução de dano ${e.v}`;
      case 'carga': return `${s(e.v)} espaços de carga`;
      case 'danoCorpo': return `${s(e.v)} no dano corpo a corpo`;
      case 'ataque': return `${s(e.v)} nos testes de ataque`;
      case 'penArmadura': return `penalidade de armadura ${s(e.v)}`;
      case 'defesaSomaAtr': return `soma ${NOME_ATR[e.a]} na Defesa`;
      case 'danoExtraCorpo': return `+${e.texto} nos ataques corpo a corpo`;
      default: return e.t;
    }
  }

  /**
   * Efeitos dos itens em uso, pela regra de acúmulo (LB p. 183 e 277): bônus de itens na mesma característica
   * não se somam (vale o maior); penalidades somam; o mesmo item soma tudo o que dá. Itens vestidos além do
   * limite (4, LB p. 97) não dão benefício. Cada item ganha i.relatorio com o que entrou e o que não somou.
   */
  function efeitosDeItens(itens, ctx) {
    const ativos = itens.filter((i) => i.usavel && i.emUso);
    let vestidos = 0;
    ativos.forEach((i) => { if (i.uso === 'vestido') { vestidos += 1; i.foraDoLimite = vestidos > ctx.limiteVestidos; } });
    const vale = (e) => !(e.classe && !ctx.classesIds.includes(e.classe)) && !(e.semClasse && ctx.classesIds.includes(e.semClasse)) && !(e.semProf && ctx.prof.has(e.semProf));
    const melhor = {};
    const penal = [];
    const ignorados = [];
    ativos.forEach((i) => {
      i.relatorio = { aplicados: [], ignorados: [] };
      if (i.foraDoLimite) return;
      const porChave = {};
      (i.efeitosItem || []).filter(vale).forEach((e0) => {
        let lista = [e0];
        if (e0.t === 'periciaCirculo') lista = ctx.circuloMax ? [{ t: 'pericia', p: e0.p, v: ctx.circuloMax }] : [];
        if (e0.t === 'robeArquimago') lista = ctx.circuloArcano ? [{ t: 'defesa', v: 5 + ctx.circuloArcano }, { t: 'resist', v: Math.floor((5 + ctx.circuloArcano) / 2) }] : [];
        lista.forEach((e) => {
          const k = e.t + '|' + (e.p || e.a || e.texto || '');
          if (porChave[k] && typeof e.v === 'number') porChave[k] = { ...porChave[k], v: porChave[k].v + e.v };
          else if (!porChave[k]) porChave[k] = { ...e };
        });
      });
      Object.entries(porChave).forEach(([k, e]) => {
        if (typeof e.v === 'number' && e.v === 0) return;
        if (typeof e.v === 'number' && e.v < 0) { penal.push({ e, i }); return; }
        const atual = melhor[k];
        if (!atual) { melhor[k] = { e, i }; return; }
        if (typeof e.v === 'number' && e.v > atual.e.v) { ignorados.push({ e: atual.e, i: atual.i, por: i }); melhor[k] = { e, i }; }
        else ignorados.push({ e, i, por: atual.i });
      });
    });
    const fonteDe = (i) => ({ nome: i.nome, tipo: 'item', chave: 'item.' + i.chave, escolhas: [], efeitos: [] });
    const efeitos = [...Object.values(melhor), ...penal].map(({ e, i }) => { i.relatorio.aplicados.push(descreverEfeito(e)); return { ...e, fonte: fonteDe(i) }; });
    ignorados.forEach(({ e, i, por }) => i.relatorio.ignorados.push(`${descreverEfeito(e)}: não soma com ${por.nome} (bônus de itens não se acumulam)`));
    return { efeitos, vestidos };
  }
  /** O melhor esotérico em uso para as magias de uma classe (uma magia recebe só um, LB p. 116). */
  function melhorEsoterico(itens, c) {
    let melhor = null;
    itens.filter((i) => i.eso && i.usavel && i.emUso && !i.foraDoLimite).forEach((i) => {
      let cd = 0;
      let limite = 0;
      i.eso.forEach((x) => { if ((x.classe && x.classe !== c.id) || (x.tipo && x.tipo !== c.magias.tipo)) return; cd += x.cd || 0; limite += x.limite || 0; });
      if (!(cd || limite)) return;
      if (!melhor || cd + limite > melhor.cd + melhor.limite || (cd + limite === melhor.cd + melhor.limite && cd > melhor.cd)) melhor = { cd, limite, nome: i.nome, chave: i.chave };
    });
    return melhor;
  }
  function aumentarMargem(critico, v) {
    if (!critico || !v) return critico;
    const m = /^(\d+)/.exec(critico);
    const novo = Math.max(2, (m ? Number(m[1]) : 20) - v);
    const resto = m ? critico.slice(m[0].length) : '/' + critico;
    return novo + (resto === '/x2' ? '' : resto);
  }
  // Tabela 3-3 (LB p. 99): o dano um passo acima
  const PASSO_DANO = { 1: '1d2', '1d2': '1d3', '1d3': '1d4', '1d4': '1d6', '1d6': '1d8', '1d8': '1d10', '2d4': '1d10', '1d10': '1d12', '1d12': '3d6', '2d6': '3d6', '3d4': '3d6', '3d6': '4d6', '4d6': '4d8', '2d8': '3d8', '3d8': '4d8', '4d8': '4d10', '2d10': '3d10', '3d10': '4d10', '4d10': '4d12' };
  // arma adaptável ("1d10/1d12"): cada lado sobe o seu passo
  const passoDano = (dados, n) => String(dados).split('/').map((d) => { let x = d; for (let k = 0; k < n; k++) x = PASSO_DANO[x] || x; return x; }).join('/');
  const passoAlcance = (alcance, v) => { const k = ALCANCES.indexOf(alcance); return k < 0 || !v ? alcance : ALCANCES[Math.min(ALCANCES.length - 1, k + v)]; };

  // ---------- pré-requisitos ----------
  /*
   * f: { atributos, treinadas, nivel, classe, niveisClasse?, prof, conjurador, circuloMax,
   *      poderesIds, magiasIds?, escolhas? }
   * niveisClasse: { id da classe: nível nela } (multiclasse); sem ele, vale o nível de personagem na classe f.classe.
   * Devolve ok: true (cumpre), false (falta algo) ou null (o mestre confere).
   */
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
    const poderesIds = (f.poderesIds || []).filter((x) => x !== ignorarPoder);
    const temPoder = (nome) => poderesIds.includes(d.slug(nome));
    const conhecido = (nome) => {
      const id = d.slug(nome);
      if (d.poderesPorId[id] || d.classes.some((c) => c.poderesClassePorId[id])) return { tipo: 'poder', ok: temPoder(nome) };
      if (d.magias[id]) return { tipo: 'magia', ok: (f.magiasIds || []).includes(id) };
      if (id === 'montaria' || id === 'bastiao') return { tipo: 'caminho', ok: f.escolhas ? d.slug(f.escolhas['classe.caminho-do-cavaleiro:caminho'] || '') === id : false };
      return null;
    };
    const clausulas = texto.replace(/\.$/, '').split(/,\s*/);
    for (const c0 of clausulas) {
      const c = c0.trim().replace(/ com a arma escolhida$/, '');
      let m;
      if (!c) continue;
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
        // nível de classe, não de personagem (LB p. 25)
        const cid = d.slug(m[2]);
        const nv = f.niveisClasse ? f.niveisClasse[cid] || 0 : f.classe && f.classe.id === cid ? f.nivel : 0;
        if (nv < Number(m[1])) faltas.push(c + (f.niveisClasse && nv && nv !== f.nivel ? ` (você tem ${nv})` : ''));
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
      } else if ((m = /^(um|uma|dois|duas|qualquer) poder(?:es)? de (.+)$/i.exec(c))) {
        // "um poder de armadilha", "dois poderes de armadilha", "qualquer poder de Missa"
        const pref = d.slug(m[2]) + '-';
        const q = /^(dois|duas)$/i.test(m[1]) ? 2 : 1;
        if (poderesIds.filter((x) => x.startsWith(pref)).length < q) faltas.push(c);
      } else {
        const alternativas = c.split(/\s+ou\s+/);
        const achados = alternativas.map(conhecido);
        if (achados.every(Boolean)) {
          if (!achados.some((x) => x.ok)) faltas.push(c);
        } else desconhecidos.push(c);
      }
    }
    return { ok: faltas.length === 0 && desconhecidos.length === 0 ? true : faltas.length ? false : null, faltas, desconhecidos };
  }

  /** Aumenta o multiplicador de crítico (Crítico Brutal): x3 → x4, 19 → 19/x3. */
  function aumentarMultiplicador(critico, v) {
    const m = /x(\d+)/.exec(critico);
    if (m) return critico.replace(/x\d+/, 'x' + (Number(m[1]) + v));
    return critico + '/x' + (2 + v);
  }

  // ---------- cálculo principal ----------
  function calcular(estado) {
    const d = D();
    const nivel = nivelDe(estado);
    const avisos = [];
    const pendencias = [];
    const E = estado.escolhas;
    const fontes = coletarFontes(estado);
    const efeitos = [];
    fontes.forEach((f) => f.efeitos.forEach((e) => efeitos.push({ ...e, fonte: f })));
    const somar = (t, filtro) => efeitos.filter((e) => e.t === t && (!filtro || filtro(e))).reduce((s, e) => s + (e.v || 0), 0);
    const tem = (t) => efeitos.some((e) => e.t === t);
    const prog = progressao(estado);
    // classe: a do 1º nível (perícias, proficiências e equipamento inicial vêm só dela)
    const classe = d.classesPorId[prog.principal] || null;
    const raca = d.racasPorId[estado.raca] || null;
    const classesFicha = prog.ordem.map((cid) => ({ classe: d.classesPorId[cid], nivel: prog.niveis[cid] }));
    const rotuloClasses = classesFicha.map((x) => x.classe.nome + ' ' + x.nivel).join(' / ');
    const vagasNivel = vagasDaProgressao(prog);
    // "por nível" de uma habilidade ou poder de classe conta o nível naquela classe (Poder Mágico: +1 PM por nível de mago)
    const nivelDoEfeito = (e) => (e.fonte && e.fonte.classeId ? prog.niveis[e.fonte.classeId] || 0 : nivel);

    // proficiências
    const prof = new Set();
    (classe ? classe.proficiencias : []).forEach((p) => prof.add(p));
    efeitos.filter((e) => e.t === 'proficiencia').forEach((e) => prof.add(e.v));

    // magia: atributo-chave e círculo de cada classe que lança magias (cada uma pelo seu nível de classe)
    const altArcana = efeitos.find((e) => e.t === 'atrMagiaArcana');
    const conjuracoes = classesFicha.filter((x) => x.classe.magias).map((x) => {
      let atr = x.classe.magias.atributo;
      if (altArcana && x.classe.magias.tipo === 'arcana' && atr === 'int') atr = altArcana.a;
      return { classe: x.classe, nivel: x.nivel, atr, circuloMax: circuloNoNivel(x.classe, x.nivel) };
    });
    const atrMagia = conjuracoes.length ? conjuracoes[0].atr : null;
    const conjurador = conjuracoes.length > 0;
    const circuloMax = conjuracoes.reduce((m, x) => Math.max(m, x.circuloMax), 0);

    // equipamento, antes dos atributos: itens mágicos podem aumentá-los (LB p. 277)
    const ctxEq = { prof, classe, fontes, nivel, classesIds: prog.ordem };
    const eq = montarItens(estado, ctxEq);
    const limiteVestidos = 4 + somar('vestidos');
    const doItens = efeitosDeItens(eq.itens, {
      limiteVestidos, prof, classesIds: prog.ordem, circuloMax,
      circuloArcano: conjuracoes.filter((x) => x.classe.magias.tipo === 'arcana').reduce((m, x) => Math.max(m, x.circuloMax), 0),
    });
    doItens.efeitos.forEach((e) => efeitos.push(e));
    if (doItens.vestidos > limiteVestidos) avisos.push(`${doItens.vestidos} itens vestidos com efeito; só ${limiteVestidos} dão benefício (LB p. 97). Desmarque "em uso" nos que sobram.`);

    // atributos
    const base = atributosBase(estado);
    const atributos = { ...base };
    const atrDetalhe = Object.fromEntries(ATRS.map((a) => [a, [{ de: 'Base', v: base[a], tipo: 'base' }]]));
    efeitos.filter((e) => e.t === 'atr').forEach((e) => { atributos[e.a] += e.v; atrDetalhe[e.a].push({ de: e.fonte.nome, v: e.v, tipo: e.fonte.tipo }); });
    const gastos = estado.atributos.metodo === 'pontos' ? pontosGastos(base) : null;

    // treinamento (ordem: classe fixa → origens → escolhas), LB p. 63
    const treinadas = [];
    const treinoFonte = {};
    const extraOrigem = [];
    const repetidas = [];
    const treinoChave = {};
    const fasesTreino = [
      efeitos.filter((e) => e.t === 'treino' && e.fixa),
      efeitos.filter((e) => e.t === 'treino' && e.fonte.origem),
      efeitos.filter((e) => e.t === 'treino' && !e.fixa && !e.fonte.origem),
    ];
    fasesTreino.forEach((lista, fase) => lista.forEach((e) => {
      if (treinadas.includes(e.p)) {
        // a origem repetida pela Longa Infância não ganha +2 na perícia que a primeira vez já treina (LB p. 183)
        if (fase === 1 && !(e.fonte.repetida && treinoChave[e.p] === 'origem')) extraOrigem.push({ p: e.p, v: 2, de: e.fonte.nome + ' (já treinada)' });
        else repetidas.push({ p: e.p, de: e.fonte.nome });
        return;
      }
      treinadas.push(e.p);
      treinoFonte[e.p] = e.fonte.nome;
      treinoChave[e.p] = e.fonte.chave;
    }));
    repetidas.forEach((r) => avisos.push(`${nomePericia(r.p)} foi escolhida duas vezes (${r.de}). Troque uma das escolhas.`));

    // Especialista do ladino (LB p. 50): perícias treinadas em número igual à Int; as escolhidas vão para a
    // habilidade (tela, PDF e anexo) e ficam marcadas na tabela de perícias. Escolha que deixou de ser treinada
    // ou que passou da Int não vale. Sem a habilidade (outra classe), a lista fica vazia.
    const qtdEspecialista = Math.max(0, atributos.int);
    const fonteEspecialista = fontes.find((f) => f.habId === 'especialista' && f.classeId === 'ladino');
    const especialistaEscolhidas = fonteEspecialista ? [...new Set(E['classe:especialista'] || [])] : [];
    const especialistasTreinadas = especialistaEscolhidas.filter((p) => treinadas.includes(p));
    const especialistas = especialistasTreinadas.slice(0, qtdEspecialista);
    if (fonteEspecialista) {
      fonteEspecialista.especialistas = especialistas;
      if (especialistas.length) fonteEspecialista.resumo = `${fonteEspecialista.resumo} (${especialistas.map(nomePericia).join(', ')})`;
      especialistaEscolhidas.filter((p) => !treinadas.includes(p)).forEach((p) => avisos.push(`Especialista: ${nomePericia(p)} não é mais treinada e saiu da lista. Escolha outra no passo Perícias.`));
      const sobra = especialistasTreinadas.slice(qtdEspecialista);
      if (sobra.length) avisos.push(`Especialista: com Inteligência ${qtdEspecialista} são ${qtdEspecialista} perícias; ${sobra.map(nomePericia).join(', ')} ficou de fora. Ajuste no passo Perícias.`);
    }

    // armadura e escudo vestidos
    const emUso = eq.itens.filter((i) => i.usavel && i.emUso);
    const armadura = emUso.find((i) => i.categoria === 'armadura');
    const escudo = emUso.find((i) => i.categoria === 'escudo');
    if (emUso.filter((i) => i.categoria === 'armadura').length > 1) avisos.push('Mais de uma armadura marcada como "em uso"; só a primeira conta.');
    if (emUso.filter((i) => i.categoria === 'escudo').length > 1) avisos.push('Mais de um escudo marcado como "em uso"; só o primeiro conta.');
    const pesada = !!(armadura && armadura.dados.peso === 'pesada');
    if (pesada && !prof.has('pesada')) avisos.push(`Você não é proficiente com armaduras pesadas: a penalidade de ${armadura.nome} vale em todas as perícias de For e Des (LB p. 107).`);
    if (escudo && !prof.has('escudo')) avisos.push(`Você não é proficiente com escudos: a penalidade de ${escudo.nome} vale em todas as perícias de For e Des (LB p. 107).`);
    if (classe && classe.semArmadura && armadura) avisos.push('Magos começam sem armadura (LB p. 95).');
    classesFicha.map((x) => x.classe).filter((c) => c.armadurasPermitidas).forEach((c) => emUso.filter((i) => (i.categoria === 'armadura' || i.categoria === 'escudo') && !c.armadurasPermitidas.includes(i.ref)).forEach((i) => avisos.push(`Devoto da Natureza: druidas não usam armaduras e escudos de metal (${i.nome}). Violar a restrição tira todos os PM (LB p. 46).`)));
    const santo = fontes.find((f) => f.tipo === 'santo');
    if (santo && santo.santo.semArmaduraPesada && pesada) avisos.push(`A norma de ${santo.nome} proíbe armaduras pesadas.`);
    if (santo && santo.santo.semCortePerfuracao) eq.itens.filter((i) => i.categoria === 'arma' && /Corte|Perfuração/.test(i.dados.tipo || '')).forEach((i) => avisos.push(`A norma de São Arnaldo proíbe armas de corte ou perfuração (${i.nome}).`));
    if (raca && raca.id === 'gigante' && armadura) avisos.push('Gigantes só vestem armaduras feitas para seu tamanho (LB p. 20).');

    // efeitos que dependem da armadura vestida
    const condicaoOk = (e) => !(e.semPesada && pesada) && !(e.soPesada && !pesada) && !(e.comArmadura && !armadura) && !(e.armadura && !(armadura && armadura.ref === e.armadura));
    for (let i = efeitos.length - 1; i >= 0; i--) if (!condicaoOk(efeitos[i])) efeitos.splice(i, 1);
    // Encouraçado: o bônus aumenta em +2 para cada outro poder que tenha Encouraçado como pré-requisito (LB p. 87)
    {
      const iEnc = efeitos.findIndex((e) => e.t === 'defesa' && e.fonte && e.fonte.poder && e.fonte.poder.id === 'encouracado');
      if (iEnc >= 0) {
        const preReqDe = (id) => ((d.poderesPorId[id] || d.classes.map((c) => c.poderesClassePorId[id]).find(Boolean) || {}).preRequisito || '');
        const dependentes = fontes.filter((f) => f.tipo === 'poder' && f.poder && /Encouraçado/.test(preReqDe(f.poder.id))).length;
        if (dependentes) efeitos[iEnc] = { ...efeitos[iEnc], v: efeitos[iEnc].v + 2 * dependentes };
      }
    }
    // Equipamento Padrão: empunhando a arma de Especialização em Arma e vestindo a armadura de Especialista em
    // Armadura, os dois poderes dobram (LB p. 62). A ficha supõe a arma em punho e avisa.
    const armasEspecializadas = efeitos.filter((e) => e.t === 'armaBonus' && e.especializacao).map((e) => e.arma);
    const armaEspNaMao = eq.itens.find((i) => i.categoria === 'arma' && i.dados && armasEspecializadas.includes(i.dados.id));
    const equipamentoPadrao = efeitos.some((e) => e.t === 'equipamentoPadrao') && armaEspNaMao && efeitos.some((e) => e.especialista);
    if (equipamentoPadrao) {
      efeitos.forEach((e, k) => { if (e.especialista) efeitos[k] = { ...e, v: e.v * 2, fonte: { ...e.fonte, nome: `${e.fonte.nome} ×2 (Equipamento Padrão, empunhando ${armaEspNaMao.nome.toLowerCase()})` } }; });
      efeitos.forEach((e, k) => { if (e.t === 'armaBonus' && e.especializacao) efeitos[k] = { ...e, dano: e.dano * 2 }; });
    }

    // carga (LB p. 97)
    const forca = atributos.for;
    const limiteCargaDet = [{ de: 'base', v: 10 }, { de: 'For', v: forca >= 0 ? 2 * forca : forca }];
    efeitos.filter((e) => e.t === 'carga').forEach((e) => limiteCargaDet.push({ de: e.fonte ? e.fonte.nome : 'carga', v: e.v }));
    // Inventário Organizado: soma Int no limite e itens de meio espaço ocupam 1/4 (LB p. 90)
    efeitos.filter((e) => e.t === 'cargaAtr').forEach((e) => limiteCargaDet.push({ de: `${ABREV[e.a]} (${e.fonte ? e.fonte.nome : ''})`, v: atributos[e.a] }));
    const limiteCarga = limiteCargaDet.reduce((s, x) => s + x.v, 0);
    const quarto = efeitos.find((e) => e.t === 'meioEspacoQuarto');
    if (quarto) eq.itens.filter((i) => i.espacosUn === 0.5).forEach((i) => { i.espacosUn = 0.25; i.espacos = 0.25 * i.qtd; i.espacosNota = `¼ de espaço (${quarto.fonte ? quarto.fonte.nome : ''})`; });
    const carga = eq.itens.reduce((s, i) => s + (i.espacos || 0), 0);
    const sobrecarregado = carga > limiteCarga;
    if (carga > 2 * limiteCarga) avisos.push(`Carga ${dec(carga)} passa do dobro do limite (${2 * limiteCarga}): impossível carregar tudo.`);
    else if (sobrecarregado) avisos.push(`Sobrecarregado: ${dec(carga)} de ${limiteCarga} espaços (penalidade de armadura –5 e –3m de deslocamento).`);

    // penalidade de armadura (Casaco Longo soma –2, LB p. 115)
    const penArmadura = (armadura ? armadura.dados.penalidade : 0) + (escudo ? escudo.dados.penalidade : 0) + (sobrecarregado ? -5 : 0) + somar('penArmadura');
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
        const solidez = escudo && efeitos.find((e) => e.t === 'solidez');
        if (solidez) { const v = escudo.dados.defesa + somar('escudoBonus') + ((escudo.mods || {}).defesa || 0); if (v) { outros += v; det.push({ de: `${solidez.fonte.nome} (${escudo.nome})`, v }); } }
      }
      if (penArmadura && p.penalidadeArmadura) { outros += penArmadura; det.push({ de: 'Penalidade de armadura', v: penArmadura }); }
      else if (penNaoProf && ['for', 'des'].includes(a)) { outros += penNaoProf; det.push({ de: 'Armadura/escudo sem proficiência', v: penNaoProf }); }
      if (['iniciativa', 'percepcao'].includes(p.id)) elmos.forEach((el) => {
        const v = el.ref === 'elmo-pesado' ? (prof.has('pesada') ? -2 : -5) : (prof.has('pesada') ? 0 : -2);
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

    // PV (LB p. 25 e p. 70; classes p. 26–62). Con soma em todos os níveis, retroativa.
    let pv = null;
    const pvDet = [];
    if (classe) {
      const con = atributos.con;
      pvDet.push({ de: `${classe.nome} (1º nível)`, v: classe.pv1 }, { de: 'Constituição', v: con });
      let total = classe.pv1 + con;
      // cada nível seguinte dá os PV por nível da sua classe; o 1º nível de uma classe nova também (LB p. 25)
      classesFicha.forEach(({ classe: c, nivel: nc }) => {
        const q = c.id === classe.id ? nc - 1 : nc;
        if (q <= 0) return;
        const v = q * Math.max(1, c.pvNivel + con);
        total += v;
        const cada = `${c.pvNivel} ${con >= 0 ? '+' : '–'} ${Math.abs(con)} Con cada${c.pvNivel + con < 1 ? ', mínimo 1' : ''}`;
        pvDet.push({ de: prog.multiclasse ? `${c.nome}, ${q} nível${q > 1 ? 'is' : ''}${c.id === classe.id ? ' seguinte' + (q > 1 ? 's' : '') : ''} (${cada})` : `Níveis 2 a ${nivel} (${cada})`, v });
      });
      efeitos.filter((e) => e.t === 'pv1' || e.t === 'pv').forEach((e) => { total += e.v; pvDet.push({ de: e.fonte.nome, v: e.v }); });
      efeitos.filter((e) => e.t === 'pvNivel').forEach((e) => { const v = e.v * nivelDoEfeito(e); total += v; pvDet.push({ de: e.fonte.nome, v }); });
      efeitos.filter((e) => e.t === 'pvNivelSeguinte').forEach((e) => { if (nivel > 1) { total += e.v * (nivel - 1); pvDet.push({ de: e.fonte.nome, v: e.v * (nivel - 1) }); } });
      efeitos.filter((e) => e.t === 'pvAtr').forEach((e) => { total += atributos[e.a]; pvDet.push({ de: `${e.fonte.nome} (${ABREV[e.a]})`, v: atributos[e.a] }); });
      pv = Math.max(1, total);
    }

    // PM
    let pm = null;
    const pmDet = [];
    if (classe) {
      // some os PM de cada classe (LB p. 25)
      let total = 0;
      classesFicha.forEach(({ classe: c, nivel: nc }) => {
        const v = c.pmNivel * nc;
        total += v;
        pmDet.push({ de: nc > 1 || prog.multiclasse ? `${c.nome} (${c.pmNivel} × ${nc} níve${nc > 1 ? 'is' : 'l'})` : c.nome, v });
      });
      // o atributo-chave das magias soma nos PM; o mesmo atributo não soma duas vezes (LB p. 183)
      [...new Set(conjuracoes.map((x) => x.atr))].forEach((a) => { total += atributos[a]; pmDet.push({ de: `Magias (${ABREV[a]})`, v: atributos[a] }); });
      efeitos.filter((e) => e.t === 'pm').forEach((e) => { total += e.v; pmDet.push({ de: e.fonte.nome, v: e.v }); });
      efeitos.filter((e) => e.t === 'pmNivel').forEach((e) => { const v = e.v * nivelDoEfeito(e); total += v; pmDet.push({ de: e.fonte.nome, v }); });
      efeitos.filter((e) => e.t === 'pmMeioNivel').forEach((e) => { const v = e.v * Math.floor(nivel / 2); if (v) { total += v; pmDet.push({ de: e.fonte.nome, v }); } });
      const atrsNosPM = new Set(conjuracoes.map((x) => x.atr));
      efeitos.filter((e) => e.t === 'pmAtr').forEach((e) => {
        if (atrsNosPM.has(e.a)) return; // "um clérigo/druida não soma duas vezes sua Sabedoria aos pontos de mana"
        atrsNosPM.add(e.a);
        total += atributos[e.a]; pmDet.push({ de: `${e.fonte.nome} (${ABREV[e.a]})`, v: atributos[e.a] });
      });
      pm = Math.max(0, total);
    }

    // Defesa (LB p. 71)
    // bônus que somam um atributo na Defesa (Insolência, Roupa de Bobo). Um mesmo atributo não soma duas vezes
    // na mesma característica (LB p. 183: "um bucaneiro/nobre não soma duas vezes seu Carisma na Defesa")
    const somasDeAtributo = (atrBase) => {
      const porAtr = {};
      const guardar = (a, v, de) => { if (a === atrBase || !v) return; if (!porAtr[a] || v > porAtr[a].v) porAtr[a] = { v, de: `${de} (${ABREV[a]})` }; };
      if (!pesada) efeitos.filter((e) => e.t === 'defesaAtrLimitado').forEach((e) => guardar(e.a, Math.max(0, Math.min(atributos[e.a], nivel)), e.fonte.nome));
      efeitos.filter((e) => e.t === 'defesaSomaAtr').forEach((e) => guardar(e.a, atributos[e.a], e.fonte.nome));
      return Object.values(porAtr);
    };
    const somaCom = (a) => (a ? atributos[a] : 0) + somasDeAtributo(a).reduce((s, x) => s + x.v, 0);
    let atrDef = 'des';
    // Autoconfiança e afins: usa o outro atributo se a Defesa final ficar maior
    const alternativo = efeitos.find((e) => e.t === 'defesaAtrAlternativo');
    if (alternativo && somaCom(alternativo.a) > somaCom('des')) atrDef = alternativo.a;
    let valorAtrDef = atributos[atrDef];
    if (pesada) {
      // armadura pesada não soma atributo, salvo Armadura Brilhante (Car)
      const brilhante = efeitos.find((e) => e.t === 'defesaAtrPesada');
      if (brilhante && atributos[brilhante.a] > 0) { atrDef = brilhante.a; valorAtrDef = atributos[brilhante.a]; } else { atrDef = null; valorAtrDef = 0; }
      // melhoria Delicada: aplica 1 ponto de Destreza (LB p. 123)
      if (armadura.dados.delicada && !atrDef && atributos.des > 0) { atrDef = 'des'; valorAtrDef = 1; }
    }
    const bonusArmadura = armadura ? armadura.dados.defesa : 0;
    const bonusEscudo = escudo ? escudo.dados.defesa + somar('escudoBonus') : 0;
    let defOutros = 0;
    const defDet = [];
    efeitos.filter((e) => e.t === 'defesa').forEach((e) => { defOutros += e.v; defDet.push({ de: e.fonte.nome, v: e.v }); });
    // Insolência (limitada pelo nível, sem armadura pesada) e Roupa de Bobo (LB p. 286), cada atributo uma vez
    somasDeAtributo(atrDef).forEach((x) => { defOutros += x.v; defDet.push(x); });
    const defesa = { total: 10 + valorAtrDef + bonusArmadura + bonusEscudo + defOutros, atributo: atrDef, valorAtributo: valorAtrDef, armadura: bonusArmadura, escudo: bonusEscudo, outros: defOutros, detalhes: defDet, nomeArmadura: armadura && armadura.nome, nomeEscudo: escudo && escudo.nome, penalidade: penArmadura };

    // deslocamento (LB p. 71)
    const baseDesl = efeitos.filter((e) => e.t === 'deslocBase').reduce((m, e) => e.v, 9);
    let deslocamento = baseDesl + somar('desloc');
    const semReducao = tem('semReducaoArmadura');
    if (pesada && !semReducao && !tem('semReducaoArmaduraPesada')) deslocamento -= 3;
    // cota de anéis: –1,5m que, como a de armadura pesada, não vale para quem ignora redução por armadura (LB p. 108)
    if (!semReducao) deslocamento += somar('deslocArmadura');
    if (sobrecarregado && !semReducao) deslocamento -= 3;

    // ataques
    const ataqueGeral = somar('ataque');
    const danoCorpo = somar('danoCorpo');
    const danoArco = somar('danoArco');
    const danoTodos = somar('danoTodos');
    const critMais = somar('criticoCorpo');
    const danoAtrLim = efeitos.filter((e) => e.t === 'danoAtrLimitado');
    const arcosSimples = tem('arcosSimples');
    const acuidade = tem('acuidade');
    const arremessoPotente = tem('arremessoPotente');
    const penMarcialExotica = somar('penalidadeMarcialExotica');
    const extrasCorpo = efeitos.filter((e) => e.t === 'danoExtraCorpo').map((e) => e.texto);
    const luta = pericia('luta');
    const pontaria = pericia('pontaria');
    const ataques = eq.itens.filter((i) => i.categoria === 'arma' && i.dados && i.dados.dano).map((i) => {
      const w = i.dados;
      const props = w.propriedades || [];
      const distancia = w.proposito === 'distancia';
      const arremesso = props.includes('arremesso');
      let atrAtaque = distancia ? 'des' : 'for';
      let atrDano = distancia ? (arremesso || props.includes('somaFor') ? 'for' : null) : 'for';
      const leveOuAgil = w.empunhadura === 'leve' || props.includes('agil');
      const podeDes = !distancia && (props.includes('ligeira') || (acuidade && leveOuAgil));
      if (podeDes && atributos.des > atributos.for) { atrAtaque = 'des'; if (acuidade && leveOuAgil) atrDano = 'des'; }
      // Acuidade com Arma vale também para armas de arremesso: Des no ataque e no dano (LB p. 84)
      if (acuidade && arremesso && atributos.des > atributos.for) atrDano = 'des';
      // Arremesso Potente: For em vez de Des no ataque com arma de arremesso (LB p. 84)
      if (arremesso && arremessoPotente && atributos.for > atributos[atrAtaque]) atrAtaque = 'for';
      const pericia_ = distancia ? pontaria : luta;
      let teste = pericia_.total - atributos[pericia_.atributo] + atributos[atrAtaque];
      const notas = [];
      teste += ataqueGeral;
      let proficiente = w.proficiencia === 'simples' || w.proficiencia === 'natural' || prof.has(w.proficiencia) || prof.has(w.id) || (arcosSimples && i.dados.arco);
      // espada bastarda, machado anão e sabre élfico: sem a proficiência exótica, servem como arma marcial de duas mãos
      const soDuasMaos = !proficiente && props.includes('marcialDuasMaos') && prof.has('marcial');
      if (soDuasMaos) { proficiente = true; notas.push('só com as duas mãos (como arma marcial)'); }
      if (!proficiente) { teste -= 5; notas.push('não proficiente –5'); }
      if (penMarcialExotica && (w.proficiencia === 'marcial' || w.proficiencia === 'exotica') && !(arcosSimples && w.arco)) { teste += penMarcialExotica; notas.push('Primitivo –5'); }
      if (props.includes('desbalanceada')) { teste -= 2; notas.push('desbalanceada –2'); }
      let danoBonus = atrDano ? atributos[atrDano] : 0;
      if (!distancia) danoBonus += danoCorpo;
      if (w.arco) danoBonus += danoArco;
      danoBonus += danoTodos;
      danoAtrLim.forEach((e) => {
        const vale = e.arma === 'distancia' ? distancia : !distancia && leveOuAgil;
        const v = vale ? Math.max(0, Math.min(atributos[e.a], nivel)) : 0;
        if (v) { danoBonus += v; notas.push(`${e.fonte.nome} +${v}`); }
      });
      efeitos.filter((e) => e.t === 'armaBonus' && e.arma === w.id).forEach((e) => { teste += e.ataque || 0; danoBonus += e.dano || 0; });
      // poderes com bônus para um tipo de arma (Estilo de Disparo, Precisão Letal…)
      const tipoArma = { todas: true, disparo: distancia && !arremesso, duasMaos: !distancia && (w.empunhadura === 'duas' || soDuasMaos), alongada: props.includes('alongada'), arremesso, exotica: w.proficiencia === 'exotica', umaMaoCorpo: !distancia && !i.natural && (w.empunhadura === 'leve' || w.empunhadura === 'uma'), natural: !!i.natural };
      let margemPoderes = 0;
      efeitos.filter((e) => e.t === 'armaCond').forEach((e) => {
        const nome = e.fonte ? e.fonte.nome : '';
        const at = (e.ataque || 0) + (e.ataqueSe && tem(e.ataqueSe) ? e.ataqueSeV || 0 : 0);
        const dn = (e.dano || 0) + (e.danoAtr ? atributos[e.danoAtr] : 0);
        const partes = (x, y) => [x ? `${sinal(x)} no ataque` : '', y ? `${sinal(y)} no dano` : ''].filter(Boolean).join(' e ');
        // arma arremessável (adaga, lança…): o bônus vale só quando arremessada
        if (e.alvo === 'arremesso' && props.includes('arremessavel')) { if (at || dn) notas.push(`arremessada: ${partes(at, dn)} (${nome})`); return; }
        if (!tipoArma[e.alvo]) return;
        if (e.nota) { notas.push(`${nome}: ${e.nota}`); return; }
        teste += at; danoBonus += dn; margemPoderes += e.margem || 0;
        const txt = [partes(at, dn), e.margem ? `margem de ameaça +${e.margem}` : ''].filter(Boolean).join(', ');
        if (txt) notas.push(`${nome} ${txt}`);
      });
      // item mágico, melhorias e Arcanium da própria arma (somam entre si: são do mesmo item, LB p. 125)
      const mods = i.mods || {};
      teste += mods.ataque || 0;
      danoBonus += mods.dano || 0;
      const extras = [...(mods.extra || []), ...(distancia ? [] : extrasCorpo)];
      // Mestre em Arma: o dano da arma escolhida aumenta um passo (LB p. 62)
      const passosArma = efeitos.filter((e) => e.t === 'armaPasso' && e.arma === w.id).reduce((s, e) => s + e.v, 0);
      // usada com as duas mãos por não ter a proficiência exótica: vale o dano de duas mãos da arma adaptável
      const danoArma = soDuasMaos && /\//.test(w.dano) ? w.dano.split('/')[1] : w.dano;
      const dadosBase = passoDano(mods.danoBase || danoArma, passosArma);
      efeitos.filter((e) => e.t === 'armaPasso' && e.arma === w.id).forEach((e) => notas.push(`${e.fonte.nome}: dano +1 passo; 2 PM rerola o ataque`));
      const dano = dadosBase + (danoBonus ? (danoBonus > 0 ? '+' : '') + danoBonus : '') + extras.map((x) => '+' + x.split(' ')[0]).join('');
      extras.filter((x) => / /.test(x)).forEach((x) => notas.push('+' + x));
      (mods.notas || []).forEach((n) => notas.push(n));
      let critico = w.critico || 'x2';
      if (mods.margem) critico = aumentarMargem(critico, mods.margem);
      if (margemPoderes) critico = aumentarMargem(critico, margemPoderes);
      if (critMais && (!distancia || arremesso)) critico = aumentarMultiplicador(critico, critMais);
      if (mods.mult) critico = aumentarMultiplicador(critico, mods.mult);
      if (props.includes('arremessavel')) {
        const atrArr = arremessoPotente && atributos.for > atributos.des ? 'for' : 'des';
        notas.push(`arremesso: Pontaria ${sinal(pontaria.total - atributos[pontaria.atributo] + atributos[atrArr] + ataqueGeral + (mods.ataque || 0))}${atrArr === 'for' ? ' (For, Arremesso Potente)' : ''}${acuidade && atributos.des > atributos.for ? ', dano com Des (Acuidade)' : ''}`);
      }
      return {
        nome: i.nome, teste, testeTexto: sinal(teste), dano, critico, alcance: passoAlcance(w.alcance, mods.alcance) || '—',
        tipo: mods.tipo || w.tipo || '', espacos: i.espacosUn, notas, distancia, chave: i.chave,
        // partes da conta, para as formas de ataque refazerem o cálculo
        base: { dados: dadosBase, bonus: danoBonus, extras, atrAtaque, atrDano, corpo: !distancia, distancia, arremesso: arremesso || props.includes('arremessavel'), tipo: mods.tipo || w.tipo || '', leveOuAgil, magica: !!(mods.ataque || mods.dano || i.magico) },
      };
    });

    // magias (LB p. 129–132 e páginas das classes). Multiclasse: cada classe com sua lista, seu círculo,
    // suas magias conhecidas e limite de PM igual ao nível nela (LB p. 181); a CD usa o nível de personagem (p. 184).
    const magiasConhecidas = [];
    const cdBase = 10 + Math.floor(nivel / 2);
    const cdArcana = somar('cdArcana');
    const cdFortalecida = tem('cdMagiaFortalecida') ? (circuloMax >= 4 ? 2 : 1) : 0;
    const cdTodas = somar('cdMagias');
    const tradicao = fontes.find((f) => f.tipo === 'tradicao');
    // efeitos de magia vindos de uma classe valem para ela; os outros, para a primeira classe que lança magias
    const daConjuracao = (t, cj, i) => efeitos.filter((e) => e.t === t && (e.fonte.classeId ? e.fonte.classeId === cj.classe.id : i === 0)).reduce((s, e) => s + (e.v || 0), 0);
    conjuracoes.forEach((cj, i) => {
      const c = cj.classe;
      cj.lista = listaDeMagiasDaClasse(estado, c, cj.circuloMax);
      cj.qtd = magiasDaClasseNoNivel(c, cj.nivel) + (c.id === 'mago' && tradicao && tradicao.tradicao.magiasExtras ? (tradicao.tradicao.magiasExtras === 'circulo' ? cj.circuloMax : tradicao.tradicao.magiasExtras) : 0) + daConjuracao('magiasExtras', cj, i);
      cj.foraPermitidas = daConjuracao('magiasForaLista', cj, i);
      cj.cd = cdBase + atributos[cj.atr] + (c.magias.tipo === 'arcana' ? cdArcana : 0) + cdFortalecida + cdTodas;
      // de onde vem cada parte da CD e do limite, para a ficha explicar a conta
      const nomeDe = (t) => { const e = efeitos.find((x) => x.t === t); return e ? e.fonte.nome : t; };
      cj.cdDet = [{ de: ABREV[cj.atr], v: atributos[cj.atr] }];
      if (c.magias.tipo === 'arcana') efeitos.filter((e) => e.t === 'cdArcana').forEach((e) => cj.cdDet.push({ de: e.fonte.nome, v: e.v }));
      if (cdFortalecida) cj.cdDet.push({ de: nomeDe('cdMagiaFortalecida'), v: cdFortalecida });
      efeitos.filter((e) => e.t === 'cdMagias').forEach((e) => cj.cdDet.push({ de: e.fonte.nome, v: e.v }));
      cj.limitePM = cj.nivel;
      cj.limiteDet = [];
      // Magia Ilimitada (LB p. 93): soma o atributo-chave no limite de PM por magia
      if (tem('limitePMAtr')) { cj.limitePM = Math.max(1, cj.limitePM + atributos[cj.atr]); cj.limiteDet.push({ de: `${ABREV[cj.atr]} (${nomeDe('limitePMAtr')})`, v: atributos[cj.atr] }); }
      // esotérico empunhado: o melhor para esta classe soma na CD e no limite de PM das magias (LB p. 116)
      cj.esoterico = melhorEsoterico(eq.itens, c);
      if (cj.esoterico) {
        cj.cd += cj.esoterico.cd; cj.limitePM += cj.esoterico.limite;
        if (cj.esoterico.cd) cj.cdDet.push({ de: cj.esoterico.nome.toLowerCase(), v: cj.esoterico.cd });
        if (cj.esoterico.limite) cj.limiteDet.push({ de: cj.esoterico.nome.toLowerCase(), v: cj.esoterico.limite });
      }
      cj.escolhidas = magiasEscolhidasDe(estado, c.id).filter((id) => d.magias[id]);
      const quando = prog.multiclasse ? `com ${cj.nivel} níve${cj.nivel > 1 ? 'is' : 'l'} de ${c.nome.toLowerCase()}` : `no ${nivel}º nível`;
      const deQuem = conjuracoes.length > 1 ? ` de ${c.nome.toLowerCase()}` : '';
      let foraUsadas = 0;
      cj.escolhidas.forEach((id) => {
        const m = d.magias[id];
        const circ = m.circulo || 1;
        const naLista = !cj.lista || cj.lista.ids.includes(id);
        if (magiasConhecidas.find((x) => x.id === id)) avisos.push(`${m.nome} foi escolhida em duas classes; troque uma delas no passo Magias.`);
        magiasConhecidas.push({ id, nome: m.nome, circulo: circ, custo: CUSTO_CIRCULO[circ], atributo: cj.atr, cd: cj.cd, de: c.nome, classeId: c.id, magia: m, foraDaLista: !naLista });
        if (circ > cj.circuloMax) avisos.push(`${m.nome} é de ${circ}º círculo; ${quando} você lança até o ${cj.circuloMax}º.`);
        else if (!naLista && cj.lista) {
          foraUsadas++;
          if (foraUsadas > cj.foraPermitidas) avisos.push(`${m.nome} não está na lista de magias de ${cj.lista.nome}.`);
        }
      });
      // Tradição Elemental: não aprende magias de dano dos outros tipos (LB p. 55)
      const elemento = c.id === 'mago' && tradicao && tradicao.tradicao.id === 'elemental' ? E['tradicao:elemento'] : null;
      if (elemento) cj.escolhidas.forEach((id) => {
        const te = tiposElementais(d.magias[id]);
        const outros = te.tipos.filter((t) => t !== elemento);
        if (outros.length && !te.escolhaLivre) avisos.push(`${d.magias[id].nome} causa dano de ${outros.join(' e ')}; a Tradição Elemental (${elemento}) não aprende essa magia (LB p. 55).`);
      });
      if (cj.escolhidas.length < cj.qtd) pendencias.push({ passo: 'magias', texto: `Escolha ${cj.qtd - cj.escolhidas.length} magia(s)${deQuem}` });
      if (cj.escolhidas.length > cj.qtd) avisos.push(`Você escolheu ${cj.escolhidas.length} magias${deQuem}, mas conhece ${cj.qtd} ${quando}.`);
    });
    const cj0 = conjuracoes[0] || null;
    const qtdMagias = cj0 ? cj0.qtd : 0;
    const magiasForaPermitidas = cj0 ? cj0.foraPermitidas : somar('magiasForaLista');
    const magiaBizarraDupla = new Set();
    efeitos.filter((e) => e.t === 'magia').forEach((e) => {
      const m = d.magias[e.id];
      if (!m) return;
      if (magiasConhecidas.find((x) => x.id === e.id)) {
        if (e.fonte.chave && e.fonte.chave.includes('magia-bizarra')) { magiaBizarraDupla.add(e.id); return; }
        avisos.push(`${m.nome} já vem de ${e.fonte.nome}; troque essa escolha de magia de classe.`);
      }
      const arcanaFonte = /arcana/.test((e.fonte.escolhas.find((x) => x.tipo === 'magia') || {}).tipoMagia || '') || e.fonte.chave.startsWith('mutacao') || (e.fonte.poder && e.fonte.poder.id === 'truque-magico');
      magiasConhecidas.push({ id: e.id, nome: m.nome, circulo: m.circulo || 1, custo: CUSTO_CIRCULO[m.circulo || 1], atributo: e.atr, cd: cdBase + atributos[e.atr] + (arcanaFonte ? cdArcana : 0) + cdFortalecida + cdTodas, de: e.fonte.nome, magia: m, concedida: true, nota: e.nota || null });
    });
    const cdVontade = efeitos.find((e) => e.t === 'cdVontadeAtr');
    // servo abissal (Tradição Abissal, LB p. 55): –1 PM nas magias. É o segredo aprimorado, que vem do poder de mago
    // Segredo Aprimorado (LB p. 54), não do nível
    const cjMago = conjuracoes.find((x) => x.classe.id === 'mago');
    const servoAbissal = tradicao && tradicao.tradicao.id === 'abissal' && cjMago && fontes.some((f) => f.tipo === 'poder' && f.poder && f.poder.id === 'segredo-aprimorado');
    const reducoes = efeitos.filter((e) => e.t === 'custoMagias');
    /** CD e custo de uma magia para este personagem: Santo Otto soma Car nas magias de Vontade (LB p. 44),
     *  reduções de custo não acumulam, salvo as que dizem que sim, e nada custa menos de 1 PM (LB p. 183). */
    function ajusteDaMagia(m, atr) {
      const notas = [];
      let cd = 0;
      if (cdVontade && /vontade/i.test(m.resistencia || '') && atr !== cdVontade.a) {
        cd += atributos[cdVontade.a];
        notas.push(`${sinal(atributos[cdVontade.a])} ${ABREV[cdVontade.a]} na CD (${cdVontade.fonte.nome}, resistência de Vontade)`);
      }
      const base = CUSTO_CIRCULO[m.circulo || 1];
      const valem = reducoes.filter((r) => (!r.escolas || r.escolas.includes(m.escola)) && (!r.magia || r.magia === m.id));
      const naoCumul = valem.filter((r) => !r.cumulativo);
      if (servoAbissal) naoCumul.push({ v: 1, fonte: { nome: 'servo abissal' } });
      if (magiaBizarraDupla.has(m.id)) naoCumul.push({ v: 1, fonte: { nome: 'Magia Bizarra, aprendida de novo' } });
      const maior = naoCumul.reduce((x, r) => (!x || r.v > x.v ? r : x), null);
      const cumul = valem.filter((r) => r.cumulativo);
      const reducao = (maior ? maior.v : 0) + cumul.reduce((t, r) => t + r.v, 0);
      const custo = Math.max(1, base - reducao);
      if (reducao && custo < base) notas.push(`custa ${custo} PM em vez de ${base} (${[maior, ...cumul].filter(Boolean).map((r) => r.fonte.nome).join(' e ')})`);
      else if (reducao) notas.push(`–${reducao} PM (${[maior, ...cumul].filter(Boolean).map((r) => r.fonte.nome).join(' e ')}) só ao usar aprimoramentos: nada custa menos de 1 PM`);
      return { cd, custo, notas };
    }
    magiasConhecidas.forEach((mg) => {
      const a = ajusteDaMagia(mg.magia, mg.atributo);
      mg.cd += a.cd;
      mg.cdExtra = a.cd;
      mg.custo = a.custo;
      mg.ajustes = a.notas.concat(mg.nota ? [mg.nota] : []);
    });
    const cdMagiasClasse = cj0 ? cj0.cd : null;

    // poderes escolhidos: pré-requisitos conferidos no nível em que cada um foi escolhido
    const poderes = fontes.filter((f) => f.tipo === 'poder');
    const magiasIds = magiasConhecidas.map((m) => m.id);
    const idsDePoder = (k) => fontes.filter((f) => (f.tipo === 'poder' || f.tipo === 'mutacao') && ((f.nivelVaga || 1) < k || (f.nivelVaga || 1) === 1)).map((f) => (f.tipo === 'poder' ? f.poder.id : f.chave.replace('mutacao.', '')));
    function contextoNoNivel(k) {
      const atrs = { ...atributos };
      // aumentos de atributo escolhidos neste nível ou depois ainda não valiam
      efeitos.filter((e) => e.t === 'atr' && e.fonte.nivelVaga && e.fonte.nivelVaga >= k).forEach((e) => { atrs[e.a] -= e.v; });
      // níveis de classe que o personagem tinha ao chegar ao nível k
      const niveisClasse = Object.fromEntries(prog.ordem.map((cid) => [cid, prog.noNivel(cid, k)]));
      const lancadoras = prog.ordem.filter((cid) => d.classesPorId[cid].magias && niveisClasse[cid] > 0);
      return {
        atributos: atrs, treinadas, nivel: k, classe: d.classesPorId[prog.porNivel[k]] || classe, niveisClasse, prof,
        conjurador: lancadoras.length > 0, circuloMax: lancadoras.reduce((m, cid) => Math.max(m, circuloNoNivel(d.classesPorId[cid], niveisClasse[cid])), 0),
        poderesIds: idsDePoder(k), magiasIds, escolhas: E,
      };
    }
    poderes.forEach((p) => {
      const k = p.nivelVaga || 1;
      const r = avaliarPreRequisito(p.poder.preRequisito, contextoNoNivel(k), p.poder.id);
      p.preReq = r;
      if (r.ok === false) avisos.push(`${p.poder.nome} (${k}º nível): pré-requisito não cumprido (${r.faltas.join('; ')}).`);
      if (!parametroCompleto(p.poder, p.param)) pendencias.push({ passo: 'poderes', texto: `${p.poder.nome}: escolha ${p.poder.parametro.rotulo.toLowerCase()}` });
    });
    // repetições: só poderes que dizem que podem ser escolhidos de novo (LB p. 24)
    const vistos = {};
    poderes.forEach((p) => {
      const id = p.poder.id;
      const chaveRep = p.poder.repetivel ? id + '|' + JSON.stringify(p.param || '') : id;
      if (p.poder.repetivel && !p.poder.parametro) return;
      if (vistos[chaveRep] && id !== 'aumento-de-atributo') avisos.push(`O poder ${p.poder.nome} foi escolhido duas vezes${p.poder.repetivel ? ' com a mesma escolha' : ''}.`);
      vistos[chaveRep] = true;
    });
    // Aumento de Atributo: uma vez por patamar para o mesmo atributo
    const aumentos = {};
    poderes.filter((p) => p.poder.id === 'aumento-de-atributo' && p.param).forEach((p) => {
      const k = patamar(p.nivelVaga || 1) + '|' + p.param;
      if (aumentos[k]) avisos.push(`Aumento de Atributo em ${NOME_ATR[p.param]} duas vezes no patamar ${patamar(p.nivelVaga || 1)}; o limite é uma vez por patamar.`);
      aumentos[k] = true;
    });
    // vagas de poder por nível ainda vazias
    vagasNivel.forEach((k) => { const v = E[chaveVaga(k)]; if (!v || !v.id) pendencias.push({ passo: 'poderes', texto: `Poder do ${k}º nível` }); });

    const origemRepetida = fontes.find((f) => f.repetida);
    if (origemRepetida && !origemRepetida.escolhas.length) avisos.push(`A Longa Infância repete ${origemRepetida.nome.replace(' (Longa Infância)', '')}, que não tem escolhas: os bônus fixos não acumulam (LB p. 183), então a segunda origem não muda nada na ficha.`);

    // pendências de escolhas
    fontes.forEach((f) => f.escolhas.forEach((e) => {
      const v = E[e.chave];
      const passo = f.tipo === 'origem' ? 'origem' : f.tipo.startsWith('habilidade-raca') || f.tipo === 'raca' || f.tipo === 'mutacao' ? 'raca' : ['classe', 'tradicao', 'habilidade-classe'].includes(f.tipo) ? 'classe' : 'poderes';
      const faltando = () => pendencias.push({ passo: e.tipo === 'poder' ? 'poderes' : e.tipo === 'versatil' ? 'pericias' : e.tipo === 'especialista' ? 'pericias' : e.tipo === 'itemLivre' ? 'equipamento' : e.tipo === 'origemExtra' ? 'origem' : passo, texto: e.rotulo || (e.tipo === 'origemExtra' ? 'Longa Infância: escolha a segunda origem' : f.nome) });
      if (e.tipo === 'atributos') { if (!v || v.filter((a) => !(e.excluir || []).includes(a)).length < e.quantidade) faltando(); }
      else if (e.tipo === 'pericias') { if (!v || v.length < e.quantidade) faltando(); }
      else if (e.tipo === 'mutacoes') { if (!v || v.length < e.quantidade) faltando(); }
      else if (e.tipo === 'versatil') { if (!v || (v.pericias || []).length + (v.poder && v.poder.id ? 1 : 0) < 2) pendencias.push({ passo: 'pericias', texto: 'Versátil: duas perícias (ou uma perícia e um poder geral)' }); }
      else if (e.tipo === 'especialista') { if (qtdEspecialista > 0 && especialistas.length < qtdEspecialista) faltando(); }
      else if (e.tipo === 'itemLivre') { if (!v || !(v.texto || v.ref)) faltando(); }
      else if (e.tipo === 'magia') { if (!v || !v.id || (e.excluirMagias || []).includes(v.id)) faltando(); }
      else if (e.tipo === 'poder') { if (!v || !v.id) faltando(); }
      else if (e.opcional) { /* escolha opcional: vazia não é pendência */ }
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
      if (nivel === 1 && (eqE.dinheiroInicial == null || eqE.dinheiroInicial === '')) pendencias.push({ passo: 'equipamento', texto: 'Role ou anote os 4d6 PP iniciais' });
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
    classesFicha.forEach((x) => { if (x.classe.nota) avisos.push(x.classe.nota); });
    if (origem && origem.nota) avisos.push(origem.nota);
    if (raca && raca.id === 'elfo' && prog.ordem.includes('mago')) avisos.push('Elfo mago: Magia Antiga troca Int por Sab nas magias arcanas; o app soma Sab (e não Int) nos PM. Confira com o mestre.');

    // redução de dano: Couro Duro (Con limitada pelo nível) e habilidades
    const rdDet = [];
    const rdFonte = fontes.find((f) => f.rd);
    if (rdFonte) { const v = Math.max(0, Math.min(atributos[rdFonte.rd], nivel)); if (v) rdDet.push({ de: rdFonte.nome, v }); }
    efeitos.filter((e) => e.t === 'rd').forEach((e) => rdDet.push({ de: e.fonte.nome, v: e.v }));
    const rd = rdDet.reduce((s, x) => s + x.v, 0);

    // ---------- formas de ataque: variações de cada arma e ataques montados ----------
    const idsPoderes = new Set(poderes.map((f) => f.poder.id));
    const habsClasse = fontes.filter((f) => f.tipo === 'habilidade-classe');
    const temId = (id) => idsPoderes.has(id) || habsClasse.some((f) => f.habId === id);
    const ctxBase = { nivel, tem: temId, pesada, limitePM: nivel };
    /** Contexto da forma se o personagem a tem (null se não tem). */
    const ctxDaForma = (forma) => {
      const de = forma.de || {};
      if (de.situacao) return { ...ctxBase, n: nivel };
      if (de.poder) return idsPoderes.has(de.poder) ? { ...ctxBase, n: nivel } : null;
      if (de.habilidade) return habsClasse.some((f) => f.classeId === de.classe && f.habId === de.habilidade) ? { ...ctxBase, n: prog.niveis[de.classe] || nivel } : null;
      if (de.magia) {
        const mg = magiasConhecidas.find((m) => m.id === de.magia);
        if (!mg) return null;
        const cj = conjuracoes.find((x) => x.classe.id === mg.classeId);
        // bônus máximo dos aprimoramentos: o círculo máximo que você lança (Truque Mágico lança 1º círculo)
        return { ...ctxBase, n: nivel, magia: { custo: mg.custo, atributo: mg.atributo, circulo: mg.circulo, de: mg.de }, circulo: Math.max(cj ? cj.circuloMax : circuloMax, mg.circulo || 1), limitePM: cj ? cj.limitePM : nivel };
      }
      return null;
    };
    const formasDisponiveis = (d.formasAtaque || []).map((forma) => ({ forma, ctx: ctxDaForma(forma) })).filter((x) => x.ctx);
    const acoesExtras = (d.acoesExtras || []).filter((x) => ctxDaForma(x)).map((x) => ({ id: x.id, nome: x.nome, texto: x.texto }));
    const valeNaArma = (x, at) => !x.forma.vale || x.forma.vale(at.base, x.ctx);
    const textoQuando = (x, at) => (typeof x.forma.quando === 'function' ? x.forma.quando(at.base, x.ctx) : x.forma.quando || '');

    /** Dano extra digitado ("+1d6", "+2", "1d6 fogo"): números somam no bônus, o resto vira dado extra. */
    function lerDanoExtra(texto) {
      const r = { bonus: 0, dados: [] };
      String(texto || '').replace(/–/g, '-').split(/(?=[+-])/).map((x) => x.trim()).filter(Boolean).forEach((t) => {
        if (/^[+-]?\s*\d+$/.test(t)) r.bonus += Number(t.replace(/\s/g, ''));
        else r.dados.push(t.replace(/^\+\s*/, ''));
      });
      return r;
    }
    /**
     * Refaz a conta de um ataque com formas aplicadas (LB p. 183: bônus de magias não somam entre si,
     * a não ser que a magia diga; o +2 da investida e do flanco vale uma vez; atributo substituto só se for maior).
     */
    function aplicarFormas(at, itens, extra = {}) {
      const b = at.base;
      let teste = at.teste;
      let bonus = b.bonus;
      let passos = 0;
      let dadoArma = 0;
      let margem = 0;
      let pm = 0;
      let investida = false;
      let flanco = false;
      const dados = [];
      const notas = [];
      const quando = [];
      const magAt = [];
      const magDn = [];
      const atrsAt = [];
      const atrsDn = [];
      itens.forEach(({ forma, ef, ctx }) => {
        let a = ef.ataque || 0;
        if (ef.investida) { if (investida) a -= 2; investida = true; }
        if (ef.flanco) { if (flanco) a -= 2; flanco = true; }
        if (ef.magia && !ef.cumulativa) { magAt.push(a); magDn.push(ef.dano || 0); } else { teste += a; bonus += ef.dano || 0; }
        if (ef.dados) dados.push(...ef.dados);
        passos += ef.passos || 0;
        dadoArma += ef.dadoArma || 0;
        margem += ef.margem || 0;
        pm += ef.pm || 0;
        if (ef.atrAtaque) atrsAt.push(ef.atrAtaque);
        if (ef.atrDano) atrsDn.push(ef.atrDano);
        (ef.notas || []).forEach((n) => notas.push(itens.length > 1 ? `${forma.nome}: ${n}` : n));
        const q = textoQuando({ forma, ctx }, at);
        if (q) quando.push(itens.length > 1 ? `${forma.nome}: ${q}` : q);
      });
      if (magAt.length) { teste += Math.max(...magAt); bonus += Math.max(...magDn); if (magAt.length > 1) notas.push('bônus de magias não se somam: vale o maior (LB p. 183)'); }
      // atributo substituto (Arma Mágica, Santificar Arma): só troca se for maior
      const melhorAt = atrsAt.reduce((m, x) => (atributos[x] > atributos[m] ? x : m), b.atrAtaque);
      if (melhorAt !== b.atrAtaque) { teste += atributos[melhorAt] - atributos[b.atrAtaque]; notas.push(`${ABREV[melhorAt]} no lugar de ${ABREV[b.atrAtaque]} no ataque`); }
      if (b.atrDano) {
        const melhorDn = atrsDn.reduce((m, x) => (atributos[x] > atributos[m] ? x : m), b.atrDano);
        if (melhorDn !== b.atrDano) { bonus += atributos[melhorDn] - atributos[b.atrDano]; notas.push(`${ABREV[melhorDn]} no lugar de ${ABREV[b.atrDano]} no dano`); }
      }
      teste += Number(extra.ataque) || 0;
      const ex = lerDanoExtra(extra.dano);
      bonus += ex.bonus;
      dados.push(...ex.dados);
      margem += Number(extra.margem) || 0;
      let dadosArma = passoDano(b.dados, passos);
      const m = /^(\d+)d(\d+)$/.exec(dadosArma);
      if (dadoArma && m) dadosArma = `${Number(m[1]) + dadoArma}d${m[2]}`;
      else if (dadoArma) dados.push(`${dadoArma}d?`);
      const dano = dadosArma + (bonus ? (bonus > 0 ? '+' : '') + bonus : '') + [...b.extras.map((x) => x.split(' ')[0]), ...dados].map((x) => '+' + x).join('');
      return {
        teste, testeTexto: sinal(teste), dano, critico: aumentarMargem(at.critico, margem), alcance: at.alcance, tipo: at.tipo, espacos: at.espacos,
        notas, quando, pm, custo: pm ? `${pm} PM` : '',
      };
    }

    ataques.forEach((at, k) => {
      if (!at.chave) at.chave = 'arma.' + k;
      at.formas = formasDisponiveis.filter((x) => !x.forma.de.situacao && valeNaArma(x, at)).map((x) => ({
        ...aplicarFormas(at, [{ forma: x.forma, ef: x.forma.efeito(at.base, x.ctx), ctx: x.ctx }]),
        chave: at.chave + '|' + x.forma.id, formaId: x.forma.id, nome: x.forma.nome, nomeLinha: `${at.nome} + ${x.forma.nome}`, arma: at.nome,
        nomesPdf: [`${at.nome} + ${x.forma.nome}`, `${at.nome.split(' ')[0]} + ${x.forma.nome}`, `${at.nome.split(' ')[0]} + ${x.forma.curto}`],
        pagina: x.forma.pagina, livro: 'LB', variacao: true,
      }));
    });

    // ataques montados pelo jogador: uma arma com formas e ajustes, ou um ataque escrito à mão
    const ataquesManuais = (estado.ataquesManuais || []).map((m, k) => {
      const chave = 'manual.' + (m.id || k);
      const nota = (m.nota || '').trim();
      if (m.modo === 'livre') {
        const l = m.livre || {};
        const t = Number(String(l.teste || '').replace('–', '-').replace('+', ''));
        const temNum = String(l.teste || '').trim() !== '' && !Number.isNaN(t);
        return { chave, id: m.id, manual: true, livre: true, nome: (m.nome || '').trim() || 'Ataque', nomeLinha: (m.nome || '').trim() || 'Ataque', teste: temNum ? t : null, testeTexto: temNum ? sinal(t) : (l.teste || '—'), dano: l.dano || '—', critico: l.critico || '—', alcance: l.alcance || '—', tipo: l.tipo || '', espacos: '', notas: nota ? [nota] : [], quando: [], pm: Number(m.pm) || 0, custo: Number(m.pm) ? `${Number(m.pm)} PM` : '' };
      }
      const at = ataques.find((a) => a.chave === m.arma) || ataques[0];
      if (!at) return { chave, id: m.id, manual: true, erro: 'sem arma', nome: (m.nome || '').trim() || 'Ataque', nomeLinha: (m.nome || '').trim() || 'Ataque', testeTexto: '—', dano: '—', critico: '—', alcance: '—', tipo: '', espacos: '', notas: ['escolha uma arma no passo Equipamento'], quando: [], pm: 0, custo: '' };
      const grupos = new Set();
      const escolhidas = (m.formas || []).map((id) => formasDisponiveis.find((x) => x.forma.id === id)).filter((x) => {
        if (!x || !valeNaArma(x, at)) return false;
        if (x.forma.grupo) { if (grupos.has(x.forma.grupo)) return false; grupos.add(x.forma.grupo); }
        return true;
      });
      const r = aplicarFormas(at, escolhidas.map((x) => ({ forma: x.forma, ef: x.forma.efeito(at.base, x.ctx), ctx: x.ctx })), { ataque: m.ataque, dano: m.dano, margem: m.margem });
      const pmExtra = Number(m.pm) || 0;
      const nomeAuto = [at.nome, ...escolhidas.map((x) => x.forma.nome)].join(' + ');
      const nome = (m.nome || '').trim() || nomeAuto;
      const curtas = escolhidas.map((x) => x.forma.curto);
      const nomesPdf = (m.nome || '').trim() ? [nome] : [nomeAuto, [at.nome.split(' ')[0], ...escolhidas.map((x) => x.forma.nome)].join(' + '), [at.nome.split(' ')[0], ...curtas].join(' + '), curtas.join(' + ') || at.nome];
      return { ...r, chave, id: m.id, manual: true, arma: at.nome, armaChave: at.chave, formas: escolhidas.map((x) => x.forma.id), nome, nomeLinha: nome, nomesPdf, notas: [...r.notas, ...(nota ? [nota] : [])], pm: r.pm + pmExtra, custo: r.pm + pmExtra ? `${r.pm + pmExtra} PM` : '' };
    });

    // linhas da ficha: armas, variações de cada arma e ataques montados; o PDF tem 4 linhas
    const linhasAtaque = [];
    ataques.forEach((at) => { linhasAtaque.push({ ...at, nomeLinha: at.nome, arma: at.nome }); at.formas.forEach((v) => linhasAtaque.push(v)); });
    ataquesManuais.forEach((m) => linhasAtaque.push(m));
    const LINHAS_PDF = 4;
    const ataquesNaFicha = Array.isArray(estado.ataquesNaFicha)
      ? linhasAtaque.filter((l) => estado.ataquesNaFicha.includes(l.chave)).slice(0, LINHAS_PDF)
      : [...linhasAtaque.filter((l) => !l.variacao && !l.manual), ...ataquesManuais, ...linhasAtaque.filter((l) => l.variacao)].slice(0, LINHAS_PDF);

    // habilidades para a ficha
    const habilidades = fontes.filter((f) => !f.oculta && ['habilidade-raca', 'mutacao', 'habilidade-classe', 'santo', 'tradicao', 'origem', 'poder'].includes(f.tipo));
    const sentidos = [...new Set(efeitos.filter((e) => e.t === 'sentido').map((e) => e.v))];
    const tamanho = (efeitos.find((e) => e.t === 'tamanho') || {}).v || 'Médio';

    return {
      nivel, patamar: patamar(nivel), base, atributos, atrDetalhe, pontosGastos: gastos, pontosTotal: PONTOS_TOTAL,
      // multiclasse: classes na ordem em que entraram, com o nível em cada uma ("Ladino 3 / Soldado 1")
      classes: classesFicha, rotuloClasses, multiclasse: prog.multiclasse, progressao: prog, conjuracoes,
      raca, classe, origem, origem2: fontes.find((f) => f.chave === 'origem2') || null, santo: santo ? santo.santo : null, tradicao: tradicao ? tradicao.tradicao : null,
      fontes, efeitos, treinadas, treinoBonus: treinoV, pericias: linhasPericia, pericia, especialistas,
      pv, pvDet, pm, pmDet, limitePM: nivel, defesa, deslocamento, tamanho, sentidos, rd, rdDet,
      prof, proficiencias: [...prof].map((p) => PROFICIENCIAS[p] || (d.catalogo[p] || {}).nome || p),
      ataques, ataquesManuais, linhasAtaque, ataquesNaFicha, linhasAtaquePDF: LINHAS_PDF, acoesExtras,
      /** Formas que o montador oferece para uma arma: as do personagem e as situações gerais. */
      formasParaMontar: (chaveArma) => { const at = ataques.find((a) => a.chave === chaveArma); return at ? formasDisponiveis.filter((x) => valeNaArma(x, at)).map((x) => ({ id: x.forma.id, nome: x.forma.nome, grupo: x.forma.grupo || null, situacao: !!x.forma.de.situacao, pagina: x.forma.pagina, quando: textoQuando(x, at) })) : []; },
      magias: magiasConhecidas, ajusteDaMagia, atrMagia, cdBase, cdMagiasClasse, cdVontade, conjurador, circuloMax, qtdMagias, magiasForaPermitidas,
      habilidades, poderes, vagasNivel, contextoNoNivel, equipamento: eq, carga, limiteCarga, limiteCargaDet, cargaQuarto: quarto ? quarto.fonte.nome : null, sobrecarregado, limiteVestidos, vestidos: doItens.vestidos,
      itensComEfeito: eq.itens.filter((i) => i.usavel && (i.relatorio || (i.notas || []).length)),
      qtdInt, avisos, pendencias,
    };
  }

  /** Lista (ids) das magias que a classe pode aprender até o círculo indicado (padrão: 1º). */
  function listaDeMagiasDaClasse(estado, classe, circuloMax) {
    const d = D();
    if (!classe || !classe.magias) return null;
    let listaId = classe.magias.lista;
    let nome = classe.nome;
    if (listaId === 'santo') { listaId = estado.escolhas['classe:santo']; nome = (d.santosPorId[listaId] || {}).nome; }
    if (listaId === 'tradicao') { listaId = estado.escolhas['classe:tradicao']; nome = (d.tradicoesPorId[listaId] || {}).nome; }
    const lista = d.listas[listaId];
    if (!lista) return null;
    const max = circuloMax || Math.max(1, circuloNoNivel(classe, progressao(estado).niveis[classe.id] || 0));
    const porCirculo = {};
    for (let c = 1; c <= max; c++) porCirculo[c] = magiasDoCirculo(lista, c, estado.fontes.db);
    return { id: listaId, nome, ids: Object.values(porCirculo).flat(), porCirculo };
  }

  /** Magias de um círculo numa lista. Usa o círculo do cabeçalho da magia quando a lista diverge (erratas do livro). */
  function magiasDoCirculo(lista, circulo, comDB) {
    const d = D();
    const todas = Object.entries(lista.circulos).flatMap(([c, ids]) => ids.map((id) => ({ id, c: Number(c) })));
    return [...new Set(todas.filter(({ id, c }) => {
      const m = d.magias[id];
      if (!m) return false;
      if (!comDB && m.fonte === 'DB') return false;
      return (m.circulo || c) === circulo;
    }).map((x) => x.id))];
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
    ATRS, NOME_ATR, ABREV, CUSTO_PONTOS, PONTOS_TOTAL, CUSTO_CIRCULO, OFICIOS, PROFICIENCIAS, NIVEL_MAX,
    converterRolagem, pontosGastos, atributosBase, treinoBonus, sinal, rolar, patamar, nivelDe, chaveVaga, progressao, vagasDaProgressao, magiasEscolhidasDe, melhoriasDoItem, dependentesDe, montarPossuido, valorSuperior,
    circuloNoNivel, magiasDaClasseNoNivel, dinheiroInicialDoNivel, parametroCompleto,
    estadoNovo, calcular, coletarFontes, passoDano, avaliarPreRequisito, listaDeMagiasDaClasse, magiasDoCirculo, tiposElementais, nomePericia, rotuloParametro,
  };
})(typeof window !== 'undefined' ? window : globalThis);
