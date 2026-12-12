/* Junta o texto dos livros (gerado.js) com a mecânica (mecanica.js) em GHANOR.dados. */
(function (raiz) {
  const G = raiz.GHANOR;
  const ger = G.gerado;
  const mec = G.mecanica;
  const problemas = [];

  const semAcento = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
  const slug = (s) => semAcento(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const listaNomes = (txt) => (Array.isArray(txt) ? txt : txt.split(',')).map((x) => slug(x.trim())).filter(Boolean);
  const porId = (arr) => Object.fromEntries(arr.map((x) => [x.id, x]));

  // ---- perícias ----
  const pericias = ger.pericias;
  const periciasPorId = porId(pericias);
  const checarPericia = (id, onde) => { if (!periciasPorId[id.split(':')[0]]) problemas.push(`${onde}: perícia desconhecida "${id}"`); };

  // ---- magias e listas ----
  const magias = porId(ger.magias);
  const listas = ger.listas;

  // ---- equipamento ----
  const armas = ger.armas.map((a) => ({ ...a, propriedades: mec.armas[a.id] || [], arco: mec.arcos.includes(a.id) }));
  const catalogo = porId([...armas, ...ger.armaduras, ...ger.itens]);
  // categoria para as melhorias (LB p. 122): arma, armadura, escudo, esotérico, ferramenta ou vestuário
  const GRUPO_CAT = { Esotéricos: 'esoterico', Ferramentas: 'ferramenta', 'Vestuário': 'vestuario' };
  Object.values(catalogo).forEach((c) => {
    c.catMelhoria = c.categoria === 'arma' || c.categoria === 'armadura' || c.categoria === 'escudo' ? c.categoria : GRUPO_CAT[c.grupo] || null;
    if (c.id === 'manopla') c.catMelhoria = 'arma'; // conta como arma para receber melhorias (LB p. 116)
  });
  Object.keys(mec.efeitosItens).forEach((k) => { if (!catalogo[k]) problemas.push('efeito de item sem item: ' + k); });

  // itens especiais: melhorias (texto do livro + mecânica) e itens mágicos
  const melhorias = (ger.melhorias || []).map((t) => {
    const m = mec.melhorias[t.id];
    if (!m) problemas.push('melhoria sem mecânica: ' + t.id);
    return { ...t, ...(m || { cat: [] }) };
  });
  Object.keys(mec.melhorias).forEach((k) => { if (!melhorias.find((x) => x.id === k)) problemas.push('mecânica de melhoria sem texto: ' + k); });
  const itensMagicos = (ger.itensMagicos || []).map((t) => {
    const m = mec.itensMagicos[t.id];
    if (!m) problemas.push('item mágico sem mecânica: ' + t.id);
    const x = { ...t, ...(m || {}) };
    if (x.base && !catalogo[x.base]) problemas.push(`item mágico ${t.id}: base desconhecida "${x.base}"`);
    (x.melhorias || []).forEach((id) => { if (!mec.melhorias[id]) problemas.push(`item mágico ${t.id}: melhoria desconhecida "${id}"`); });
    if (!x.tipo) problemas.push('item mágico sem tipo: ' + t.id);
    return x;
  });
  Object.keys(mec.itensMagicos).forEach((k) => { if (!itensMagicos.find((x) => x.id === k)) problemas.push('mecânica de item mágico sem texto: ' + k); });

  // ---- raças ----
  const ORDEM_RACAS = ['humano', 'anao', 'elfo', 'gigante', 'hobgoblin', 'meio-elfo', 'aberrante', 'cambionte', 'nefilim'];
  const racas = ORDEM_RACAS.map((id) => {
    const t = ger.racas[id];
    const m = mec.racas[id];
    if (!t || !m) { problemas.push('raça sem dados: ' + id); return null; }
    const habilidades = t.habilidades.map((h) => {
      const hm = (m.habilidades || {})[h.id];
      if (!hm) problemas.push(`raça ${id}: habilidade sem mecânica "${h.id}"`);
      return { ...h, ...(hm || {}) };
    });
    Object.keys(m.habilidades || {}).forEach((k) => { if (!t.habilidades.find((h) => h.id === k)) problemas.push(`raça ${id}: mecânica sem texto "${k}"`); });
    const r = { ...t, atributos: m.atributos, efeitos: m.efeitos || [], escolhas: m.escolhas || [], habilidades };
    if (t.mutacoes) {
      r.mutacoes = t.mutacoes.map((x) => {
        const mm = m.mutacoes[x.id];
        if (!mm) problemas.push('mutação sem mecânica: ' + x.id);
        return { ...x, ...(mm || {}) };
      });
    }
    return r;
  }).filter(Boolean);

  // ---- classes ----
  // "*[Mágico]*" no fim do pré-requisito é o símbolo de efeito mágico, não uma condição.
  const MAGICO = /\.?\s*\*{1,2}\[m[áa]gico\]\*{1,2}\.?/gi;
  const limparPreReq = (s) => (s ? s.replace(MAGICO, '').replace(/\s+$/, '').replace(/\.$/, '') || null : null);
  const REPETIVEL = /pode escolher este poder (várias|quantas|outras) vezes/i;
  const classes = Object.keys(mec.classes).map((id) => {
    const t = ger.classes[id];
    const m = mec.classes[id];
    const habilidades = Object.entries(m.habilidades).map(([hid, hm]) => {
      const h = t.habilidades.find((x) => x.id === hid);
      if (!h) problemas.push(`classe ${id}: habilidade sem texto "${hid}"`);
      return { ...(h || { id: hid, nome: hid }), ...hm, id: hid };
    }).sort((a, b) => a.desde - b.desde);
    t.habilidades.forEach((h) => { if (!m.habilidades[h.id]) problemas.push(`classe ${id}: habilidade sem progressão "${h.id}"`); });
    const poderesClasse = t.poderes.map((p) => ({
      ...p, grupo: 'classe', classe: id, preRequisito: limparPreReq(p.preRequisito), magico: /\[m[áa]gico\]/i.test((p.preRequisito || '') + ' ' + p.texto),
      efeitos: mec.poderesClasse[p.id] || [], parametro: mec.poderesClasseParametro[p.id] || null, repetivel: REPETIVEL.test(p.texto),
    }));
    const c = {
      ...m, id, nome: t.nome, descricao: t.descricao,
      fixas: listaNomes(m.fixas), ou: (m.ou || []).map(listaNomes), lista: listaNomes(m.lista),
      habilidades, escolhas: m.escolhas || [], efeitos: m.efeitos || [],
      poderesClasse, poderesClassePorId: porId(poderesClasse),
    };
    [...c.fixas, ...c.ou.flat(), ...c.lista].forEach((p) => checarPericia(p, 'classe ' + id));
    return c;
  });
  const idsPoderClasse = new Set(classes.flatMap((c) => c.poderesClasse.map((p) => p.id)));
  Object.keys(mec.poderesClasse).concat(Object.keys(mec.poderesClasseParametro)).forEach((k) => { if (!idsPoderClasse.has(k)) problemas.push('efeito de poder de classe sem poder: ' + k); });

  // ---- origens ----
  const origens = Object.values(ger.origens).map((t) => {
    const m = mec.origens[t.id];
    if (!m) { problemas.push('origem sem mecânica: ' + t.id); return null; }
    (m.efeitos || []).forEach((e) => { if (e.p) checarPericia(e.p, 'origem ' + t.id); });
    const verItem = (it) => {
      if (it.ref && !catalogo[it.ref]) problemas.push(`origem ${t.id}: item desconhecido "${it.ref}"`);
      if (it.arma && !catalogo[it.arma]) problemas.push(`origem ${t.id}: arma desconhecida "${it.arma}"`);
      (it.alternativa || []).flat().forEach(verItem);
    };
    (m.itens || []).forEach(verItem);
    return { ...t, ...m, efeitos: m.efeitos || [], escolhas: m.escolhas || [], itens: m.itens || [] };
  }).filter(Boolean);
  Object.keys(mec.origens).forEach((k) => { if (!ger.origens[k]) problemas.push('mecânica de origem sem texto: ' + k); });

  // ---- santos e tradições ----
  const santos = Object.values(ger.santos).map((t) => ({ ...t, ...(mec.santos[t.id] || {}), efeitos: (mec.santos[t.id] || {}).efeitos || [] }));
  const tradicoes = Object.values(ger.tradicoes).map((t) => ({ ...t, ...(mec.tradicoes[t.id] || {}), escolhas: (mec.tradicoes[t.id] || {}).escolhas || [] }));
  [...santos, ...tradicoes].forEach((s) => { if (!listas[s.id]) problemas.push('sem lista de magias: ' + s.id); });

  // ---- poderes gerais ----
  const poderes = ger.poderesGerais.map((p) => ({ ...p, efeitos: mec.poderes[p.id] || [], parametro: mec.poderesParametro[p.id] || null }));
  Object.keys(mec.poderes).forEach((k) => { if (!poderes.find((p) => p.id === k)) problemas.push('efeito de poder sem poder: ' + k); });

  // magias concedidas existem?
  const verMagia = (e, onde) => { if (e.t === 'magia' && !magias[e.id]) problemas.push(`${onde}: magia desconhecida "${e.id}"`); };
  racas.forEach((r) => { r.habilidades.forEach((h) => (h.efeitos || []).forEach((e) => verMagia(e, 'raça ' + r.id))); (r.mutacoes || []).forEach((x) => (x.efeitos || []).forEach((e) => verMagia(e, 'mutação ' + x.id))); });
  santos.forEach((s) => s.efeitos.forEach((e) => verMagia(e, 'santo ' + s.id)));
  classes.forEach((c) => c.poderesClasse.forEach((p) => p.efeitos.forEach((e) => verMagia(e, 'poder ' + p.id))));
  Object.entries(mec.totens).forEach(([k, x]) => { if (!magias[x.magia]) problemas.push(`totem ${k}: magia desconhecida "${x.magia}"`); });

  // formas de ataque: a fonte de cada uma existe?
  const idsPoderClasseTodos = new Set(classes.flatMap((c) => c.poderesClasse.map((p) => p.id)));
  const habDe = (cid, hid) => (classes.find((c) => c.id === cid) || { habilidades: [] }).habilidades.some((h) => h.id === hid);
  mec.formasAtaque.concat(mec.acoesExtras).forEach((f) => {
    const de = f.de || {};
    if (de.poder && !poderes.find((p) => p.id === de.poder) && !idsPoderClasseTodos.has(de.poder)) problemas.push(`forma de ataque ${f.id}: poder desconhecido "${de.poder}"`);
    if (de.habilidade && !habDe(de.classe, de.habilidade)) problemas.push(`forma de ataque ${f.id}: habilidade desconhecida "${de.classe}/${de.habilidade}"`);
    if (de.magia && !magias[de.magia]) problemas.push(`forma de ataque ${f.id}: magia desconhecida "${de.magia}"`);
  });

  G.dados = {
    pericias, periciasPorId, magias, listas, armas, armaduras: ger.armaduras, itens: ger.itens, catalogo,
    racas, racasPorId: porId(racas), classes, classesPorId: porId(classes), origens, origensPorId: porId(origens),
    santos, santosPorId: porId(santos), tradicoes, tradicoesPorId: porId(tradicoes),
    poderes, poderesPorId: porId(poderes),
    totens: mec.totens, kitInicial: mec.kitInicial, armadurasIniciais: mec.armadurasIniciais, dinheiroPorNivel: mec.dinheiroPorNivel, terrenos: mec.terrenos,
    efeitosItens: mec.efeitosItens, itensMagicos, itensMagicosPorId: porId(itensMagicos), melhorias, melhoriasPorId: porId(melhorias),
    faixaMagico: mec.faixaMagico, precoMelhorias: mec.precoMelhorias, precoMortifice: mec.precoMortifice, precoArcanium: mec.precoArcanium,
    textoArcanium: ger.arcanium, textoSuperiores: ger.superiores,
    formasAtaque: mec.formasAtaque, acoesExtras: mec.acoesExtras,
    problemas, slug, semAcento,
  };
  if (problemas.length && raiz.console) console.warn('[ghanor-fichas] problemas nos dados:\n' + problemas.join('\n'));
})(typeof window !== 'undefined' ? window : globalThis);
