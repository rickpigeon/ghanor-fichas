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
  const classes = Object.keys(mec.classes).map((id) => {
    const t = ger.classes[id];
    const m = mec.classes[id];
    const nivel1 = Object.keys(m.nivel1).map((hid) => {
      const h = t.habilidades.find((x) => x.id === hid);
      if (!h) problemas.push(`classe ${id}: habilidade de 1º nível sem texto "${hid}"`);
      return { ...(h || { id: hid, nome: hid }), resumo: m.nivel1[hid] };
    });
    const c = {
      ...m, id, nome: t.nome, descricao: t.descricao,
      fixas: listaNomes(m.fixas), ou: (m.ou || []).map(listaNomes), lista: listaNomes(m.lista),
      nivel1, escolhas: m.escolhas || [], efeitos: m.efeitos || [],
      habilidadesTodas: t.habilidades, poderesClasse: t.poderes,
    };
    [...c.fixas, ...c.ou.flat(), ...c.lista].forEach((p) => checarPericia(p, 'classe ' + id));
    return c;
  });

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

  G.dados = {
    pericias, periciasPorId, magias, listas, armas, armaduras: ger.armaduras, itens: ger.itens, catalogo,
    racas, racasPorId: porId(racas), classes, classesPorId: porId(classes), origens, origensPorId: porId(origens),
    santos, santosPorId: porId(santos), tradicoes, tradicoesPorId: porId(tradicoes),
    poderes, poderesPorId: porId(poderes),
    kitInicial: mec.kitInicial, armadurasIniciais: mec.armadurasIniciais,
    problemas, slug, semAcento,
  };
  if (problemas.length && raiz.console) console.warn('[ghanor-fichas] problemas nos dados:\n' + problemas.join('\n'));
})(typeof window !== 'undefined' ? window : globalThis);
