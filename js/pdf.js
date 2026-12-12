/*
 * Exporta a ficha calculada para a ficha oficial editável (PDF da Jambô /
 * Movimento RPG). Os campos continuam editáveis. Opcionalmente acrescenta
 * páginas de anexo com o texto completo de habilidades, poderes e magias.
 */
(function (raiz) {
  const G = raiz.GHANOR;

  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const num = (n) => (n == null ? '' : String(n).replace('-', '–'));
  const dec = (n) => String(n).replace('.', ',').replace('-', '–');
  const sinal = (n) => (n == null ? '' : n >= 0 ? '+' + n : '–' + Math.abs(n));

  function base64ParaBytes(b64) {
    const bin = raiz.atob ? raiz.atob(b64) : Buffer.from(b64, 'base64').toString('binary');
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function carregarModelo() {
    if (G.fichaModeloBase64) return base64ParaBytes(G.fichaModeloBase64);
    const r = await fetch('assets/ficha-a-lenda-de-ghanor-editavel.pdf');
    return new Uint8Array(await r.arrayBuffer());
  }

  /** Troca caracteres que a Helvetica padrão (WinAnsi) não tem. */
  function saneador(fonte) {
    const cache = new Map();
    const TROCAS = { '−': '-', '≥': '>=', '≤': '<=', '→': '->', '↳': '>', '✓': 'v', '★': '*', ' ': ' ', ' ': ' ', ' ': ' ', 'ª': 'a' };
    return (s) => {
      let out = '';
      for (const ch of String(s ?? '')) {
        if (cache.has(ch)) { out += cache.get(ch); continue; }
        let r = TROCAS[ch];
        if (r === undefined) {
          try { fonte.encodeText(ch); r = ch; } catch (e) { r = ch.normalize('NFD').replace(/[̀-ͯ]/g, ''); try { fonte.encodeText(r); } catch (e2) { r = '?'; } }
        }
        cache.set(ch, r);
        out += r;
      }
      return out;
    };
  }

  /** Quebra o texto em linhas que cabem na largura. */
  function quebrar(texto, fonte, tamanho, largura) {
    const linhas = [];
    for (const par of String(texto).split('\n')) {
      const palavras = par.split(/\s+/).filter(Boolean);
      let atual = '';
      for (const p of palavras) {
        const teste = atual ? atual + ' ' + p : p;
        if (fonte.widthOfTextAtSize(teste, tamanho) <= largura) atual = teste;
        else {
          if (atual) linhas.push(atual);
          atual = p;
          while (fonte.widthOfTextAtSize(atual, tamanho) > largura && atual.length > 1) {
            let k = atual.length - 1;
            while (k > 1 && fonte.widthOfTextAtSize(atual.slice(0, k), tamanho) > largura) k--;
            linhas.push(atual.slice(0, k));
            atual = atual.slice(k);
          }
        }
      }
      linhas.push(atual);
    }
    return linhas;
  }

  const semMarkdown = (s) => String(s || '')
    .replace(/\*\*(.+?)\*\*/g, '$1').replace(/\*(.+?)\*/g, '$1')
    .replace(/^- /gm, '• ').replace(/\[mágico\]/gi, '(mágico)').replace(/^> ?/gm, '').replace(/^\s*(-{3,}|\*{3,})\s*$/gm, '');

  async function gerarPDF(ficha, estado, opcoes = {}) {
    const { PDFDocument, StandardFonts, rgb, PDFTextField } = raiz.PDFLib;
    const pdf = await PDFDocument.load(await carregarModelo());
    const helv = await pdf.embedFont(StandardFonts.Helvetica);
    const helvB = await pdf.embedFont(StandardFonts.HelveticaBold);
    const helvI = await pdf.embedFont(StandardFonts.HelveticaOblique);
    const limpar = saneador(helv);
    const form = pdf.getForm();
    const campos = new Map();
    form.getFields().forEach((f) => campos.set(norm(f.getName()), f));
    const faltando = [];
    const largura = (nome) => {
      const f = campos.get(norm(nome));
      return f ? f.acroField.getWidgets()[0].getRectangle().width - 4 : 100;
    };
    const set = (nome, valor, tamanho) => {
      const f = campos.get(norm(nome));
      if (!f || !(f instanceof PDFTextField)) { faltando.push(nome); return; }
      f.setText(limpar(valor == null ? '' : String(valor)));
      if (tamanho) {
        // alguns campos da ficha oficial (Classe) não têm aparência padrão (/DA): cria uma com Helvetica
        if (!f.acroField.getDefaultAppearance()) f.acroField.setDefaultAppearance(`/Helv ${tamanho} Tf 0 g`);
        f.setFontSize(tamanho);
      }
    };

    const d = G.dados;
    const R = G.regras;
    const desc = estado.descricao || {};

    // cabeçalho
    set('Personagem', desc.personagem);
    set('Jogador', desc.jogador);
    set('Raça', ficha.raca ? ficha.raca.nome : '');
    set('Origem', [ficha.origem && ficha.origem.nome, ficha.origem2 && ficha.origem2.nome.replace(' (Longa Infância)', '')].filter(Boolean).join(' / '));
    // multiclasse: "Clérigo 3 / Soldado 2" no campo Classe (o campo é estreito; santo e tradição ficam nas
    // habilidades e no anexo) e o nível de personagem no campo Nível (LB p. 25)
    let classe = ficha.classe ? ficha.classe.nome : '';
    if (ficha.multiclasse) classe = ficha.rotuloClasses;
    else {
      if (ficha.santo) classe += ' de ' + ficha.santo.nome;
      if (ficha.tradicao) classe += ' (' + ficha.tradicao.nome.replace('Tradição ', '') + ')';
    }
    if (ficha.multiclasse) {
      const larguraClasse = largura('Classe');
      let tam = 6;
      for (const t of [10, 9, 8, 7, 6]) if (helv.widthOfTextAtSize(limpar(classe), t) <= larguraClasse) { tam = t; break; }
      set('Classe', classe, tam);
    } else set('Classe', classe);
    set('Nível', ficha.nivel);

    // atributos
    const NOMES = { for: 'Força', des: 'Destreza', con: 'Constituição', int: 'Inteligência', sab: 'Sabedoria', car: 'Carisma' };
    R.ATRS.forEach((a) => set(NOMES[a], num(ficha.atributos[a])));

    // PV, PM
    set('PV TOTAIS', ficha.pv); set('PV ATUAIS', ficha.pv);
    set('PM TOTAIS', ficha.pm); set('PM ATUAIS', ficha.pm);

    // ataques (4 linhas): as que o jogador marcou no passo Ataques (armas, variações e ataques montados)
    const larguraAtaque = largura('ATAQUE 1');
    // nome que cabe no campo: o mais completo que caiba em 6pt ou mais (variações e ataques montados têm versões curtas)
    const nomeQueCabe = (a) => {
      const opcoes = a.nomesPdf || [a.nomeLinha || a.nome];
      const cabe = (nome, tam) => !larguraAtaque || helv.widthOfTextAtSize(limpar(nome), tam) <= larguraAtaque * 0.9;
      for (const nome of opcoes) for (const tam of [8, 7, 6]) if (cabe(nome, tam)) return [nome, tam];
      for (const nome of opcoes) if (cabe(nome, 5)) return [nome, 5];
      // nada cabe: corta o mais curto com reticências (o nome inteiro fica no anexo)
      let nome = opcoes[opcoes.length - 1];
      while (nome.length > 4 && !cabe(nome + '…', 5)) nome = nome.slice(0, -1).trimEnd();
      return [nome + '…', 5];
    };
    (ficha.ataquesNaFicha || ficha.ataques).slice(0, 4).forEach((a, i) => {
      const n = i + 1;
      const [nomeA, tam] = nomeQueCabe(a);
      set('ATAQUE ' + n, nomeA, tam);
      set('TESTE DE ATAQUE ' + n, a.testeTexto);
      set('DANO ' + n, a.dano);
      set('CRÍTICO ' + n, a.critico);
      set('ALCANCE ' + n, a.alcance && a.alcance !== '—' ? a.alcance : '—');
      set('TIPO ' + n, (a.tipo || '').replace('Perfuração', 'Perf.').replace('Impacto', 'Imp.').replace(' e ', '/'));
      set('ESPAÇO ' + n, a.espacos);
    });

    // defesa
    const df = ficha.defesa;
    set('DEFESA TOTAL', df.total);
    set('DEFESA - DESTREZA', df.atributo ? num(df.valorAtributo) + (df.atributo !== 'des' ? ' ' + R.ABREV[df.atributo] : '') : '0');
    set('BÔNUS DE ARMADURA', df.armadura);
    set('BÔNUS DE ESCUDO', df.escudo);
    set('DEFESA - OUTROS', df.outros);
    const protecoes = ficha.equipamento.itens.filter((i) => i.usavel && i.emUso && (i.categoria === 'armadura' || i.categoria === 'escudo'));
    protecoes.slice(0, 2).forEach((p, i) => {
      set('ARMADURA E ESCUDO ' + (i + 1), p.nome);
      set('DEFESA - ARMADURA E ESCUDO ' + (i + 1), '+' + (p.categoria === 'escudo' ? df.escudo : p.dados.defesa));
      set('PENALIDADE - ARMADURA E ESCUDO ' + (i + 1), num(p.dados.penalidade));
    });

    // perícias
    const COR_MARCA = rgb(0.42, 0.3, 0.05);
    let marcouEspecialista = false;
    const nomeCampo = (p) => norm(p.nome.replace(/\s*\(.*\)$/, ''));
    const ofs = ficha.pericias.filter((p) => p.base === 'oficio');
    ficha.pericias.forEach((p) => {
      let rotulo = nomeCampo(p);
      if (p.base === 'oficio') {
        const k = ofs.indexOf(p) + 1;
        if (k > 2) return;
        rotulo = 'OFICIO' + k;
        set('OFÍCIO ' + k, p.id.includes(':') ? p.id.split(':')[1] : '', 6);
      }
      const total = p.utilizavel ? sinal(p.total) : '—';
      const totalCampo = [...campos.keys()].find((k) => k === rotulo + 'TOTAL');
      if (totalCampo) set(campos.get(totalCampo).getName(), total); else faltando.push(rotulo + ' total');
      // Especialista (LB p. 50): a ficha não tem campo para isso; um ponto na margem, antes do nome da perícia
      if (totalCampo && (ficha.especialistas || []).includes(p.id)) {
        const r = campos.get(totalCampo).acroField.getWidgets()[0].getRectangle();
        pdf.getPage(0).drawCircle({ x: 387.7, y: r.y + r.height / 2, size: 1.9, color: COR_MARCA });
        marcouEspecialista = true;
      }
      const parte = (prefixo, v) => {
        const k = [...campos.keys()].find((c) => c === prefixo + rotulo);
        if (k) set(campos.get(k).getName(), v);
      };
      parte('12NIVEL', p.metadeNivel);
      parte('ATRIBUTO', num(p.atrValor) + (p.atributo !== (d.periciasPorId[p.base] || {}).atributo ? R.ABREV[p.atributo] : ''));
      parte('TREINO', p.treino || '');
      parte('OUTROS', p.outros ? num(p.outros) : '');
    });

    // legenda do ponto, no alto da coluna de perícias, à esquerda de "TOTAL"
    if (marcouEspecialista) {
      pdf.getPage(0).drawCircle({ x: 387.7, y: 669.6, size: 1.9, color: COR_MARCA });
      pdf.getPage(0).drawText('Especialista (1 PM)', { x: 391.8, y: 667.6, size: 5.8, font: helvI, color: rgb(0.1, 0.1, 0.1) });
    }

    // proficiências e outras características (5 linhas)
    const linhasProf = [];
    const profs = ['Armas simples', 'armaduras leves', ...ficha.proficiencias.map((x) => x.toLowerCase())];
    if (ficha.equipamento && ficha.raca && ficha.raca.id === 'elfo') profs.push('arcos (como armas simples)');
    linhasProf.push(profs.join(', '));
    linhasProf.push(`Deslocamento ${dec(ficha.deslocamento)}m · ${ficha.tamanho}` + (ficha.rd ? ` · RD ${ficha.rd}` : ''));
    if (ficha.sentidos.length) linhasProf.push('Sentidos: ' + ficha.sentidos.join(', '));
    if (ficha.magias.length) {
      const porAtr = [...new Set(ficha.magias.map((m) => (m.cd - (m.cdExtra || 0)) + ' (' + R.ABREV[m.atributo] + ')'))];
      // Santo Otto: Car a mais nas magias de Vontade (LB p. 44)
      if (ficha.cdVontade && ficha.magias.some((m) => m.cdExtra)) porAtr.push(`magias de Vontade ${ficha.atributos[ficha.cdVontade.a] >= 0 ? "+" : "–"}${Math.abs(ficha.atributos[ficha.cdVontade.a])} ${R.ABREV[ficha.cdVontade.a]}`);
      // limite de PM: nas magias de classe, o nível naquela classe (LB p. 181)
      const limite = ficha.multiclasse && ficha.conjuracoes.length ? ficha.conjuracoes.map((c) => `${c.limitePM} PM (${c.classe.nome.toLowerCase()})`).join(', ') : `${ficha.conjuracoes.length ? ficha.conjuracoes[0].limitePM : ficha.limitePM} PM`;
      linhasProf.push(`CD de magia ${porAtr.join(', ')} · limite ${limite}`);
    }
    // o limite de itens vestidos é 4 para todo mundo (LB p. 97): só vai para a ficha quando muda
    if (ficha.limiteVestidos !== 4) linhasProf.push(`Itens vestidos: até ${ficha.limiteVestidos}`);
    const larguraProf = largura('PROFICIÊNCIA 1');
    // 5 linhas. Primeiro um item por linha; se passar, vira um parágrafo só (itens separados por " · ") e, se
    // ainda passar, a letra diminui. Cortar perdia "Itens vestidos" e afins.
    const empacotar = (tam) => quebrar(limpar(linhasProf.join(' · ')), helv, tam, larguraProf);
    let tamProf = 7;
    let profQuebradas = linhasProf.flatMap((l) => quebrar(limpar(l), helv, tamProf, larguraProf));
    for (const tam of [7, 6.5, 6, 5.5]) {
      if (profQuebradas.length <= 5) break;
      tamProf = tam;
      profQuebradas = empacotar(tam);
    }
    if (profQuebradas.length > 5) faltando.push('proficiências: ' + (profQuebradas.length - 5) + ' linha(s) não couberam');
    profQuebradas.slice(0, 5).forEach((l, i) => set('PROFICIÊNCIA ' + (i + 1), l, tamProf));

    // habilidades e magias (28 linhas: coluna da esquerda e depois a da direita)
    const ordem = [];
    for (let i = 1; i <= 27; i += 2) ordem.push(i);
    for (let i = 2; i <= 28; i += 2) ordem.push(i);
    const larguraHab = largura('HABILIDADES  MAGIAS 1');
    const entradas = [];
    ficha.habilidades.forEach((h) => {
      let nome = h.nome;
      if (h.tipo === 'santo') nome = 'Poder concedido (' + h.nome + ')';
      if (h.tipo === 'origem') nome = 'Origem ' + h.nome;
      if (h.tipo === 'poder') nome = (h.nivelVaga > 1 ? `Poder (${h.nivelVaga}º): ` : 'Poder: ') + h.nome;
      if (h.tipo === 'mutacao' && h.nivelVaga > 1) nome = `Mutação (${h.nivelVaga}º): ${h.nome}`;
      // multiclasse: habilidades das outras classes levam o nome da classe
      if (ficha.multiclasse && h.tipo === 'habilidade-classe' && h.classeId !== ficha.classe.id) nome += ` (${d.classesPorId[h.classeId].nome.toLowerCase()})`;
      const resumo = h.resumo || (h.tipo === 'poder' ? 'p. ' + h.pagina : '');
      entradas.push({ curto: nome + (h.pagina && h.tipo !== 'poder' ? ` (p. ${h.pagina})` : h.tipo === 'poder' ? ` (p. ${h.pagina})` : ''), longo: nome + (resumo && h.tipo !== 'poder' ? ': ' + resumo : h.tipo === 'poder' ? ` (p. ${h.pagina})` : '') });
    });
    if (ficha.magias.length) {
      entradas.push({ curto: 'MAGIAS', longo: 'MAGIAS (custo em PM · CD)', titulo: true });
      ficha.magias.forEach((m) => entradas.push({ curto: `${m.nome} (${m.circulo}º, ${m.custo} PM)`, longo: `${m.nome} — ${m.circulo}º círculo, ${m.custo} PM, CD ${m.cd}` }));
    }
    // 14 linhas por coluna; um título não fica sozinho no pé da coluna da esquerda
    const montar = (modo) => entradas.reduce((linhas, e) => {
      if (e.titulo && linhas.length < 14 && linhas.length >= 12) while (linhas.length < 14) linhas.push('');
      return linhas.concat(quebrar(limpar(e[modo]), helv, 7, larguraHab).map((l, i) => (i ? '   ' + l : l)));
    }, []);
    let linhasHab = montar('longo');
    if (linhasHab.length > 28) linhasHab = montar('curto');
    if (linhasHab.length > 28) { linhasHab = linhasHab.slice(0, 27); linhasHab.push(opcoes.anexo !== false ? '(continua no anexo)' : '(não coube tudo: gere com o anexo)'); }
    linhasHab.forEach((l, i) => set('HABILIDADES  MAGIAS ' + ordem[i], l, 7));

    // equipamento (7 linhas)
    const larguraEq = largura('EQUIPAMENTO 1');
    const itensTxt = ficha.equipamento.itens.map((i) => i.nome + (i.qtd > 1 ? ' x' + i.qtd : '')).join(', ');
    let linhasEq = quebrar(limpar(itensTxt), helv, 7, larguraEq);
    if (linhasEq.length > 7) { linhasEq = linhasEq.slice(0, 6); linhasEq.push(opcoes.anexo !== false ? '(lista completa no anexo)' : '(não coube tudo: gere com o anexo)'); }
    linhasEq.forEach((l, i) => set('EQUIPAMENTO ' + (i + 1), l, 7));
    set('pp', dec(ficha.equipamento.dinheiro));
    set('CARGA', `${dec(ficha.carga)}/${ficha.limiteCarga}`);

    if (opcoes.anexo !== false) desenharAnexo(pdf, ficha, estado, { helv, helvB, helvI, limpar, rgb });

    const bytes = await pdf.save({ updateFieldAppearances: true });
    return { bytes, faltando };
  }

  // ---------- anexo ----------
  function desenharAnexo(pdf, ficha, estado, { helv, helvB, helvI, limpar, rgb }) {
    const d = G.dados;
    const L = 612, A = 792, M = 46, COL = (L - 2 * M - 18) / 2;
    const ouro = rgb(0.6, 0.45, 0.1), preto = rgb(0.1, 0.1, 0.1), cinza = rgb(0.35, 0.35, 0.35);
    let pagina, x, y, coluna;
    const nova = () => {
      pagina = pdf.addPage([L, A]);
      coluna = 0; x = M; y = A - M;
      const titulo = limpar(`Anexo — ${estado.descricao.personagem || 'Personagem'} · A Lenda de Ghanor RPG`);
      pagina.drawText(titulo, { x: M, y: A - 30, size: 8, font: helvI, color: cinza });
      pagina.drawLine({ start: { x: M, y: A - 34 }, end: { x: L - M, y: A - 34 }, thickness: 0.5, color: ouro });
      y = A - M - 4;
    };
    const proximaColuna = () => {
      if (coluna === 0) { coluna = 1; x = M + COL + 18; y = A - M - 4; } else nova();
    };
    const espaco = (h) => { if (y - h < M) proximaColuna(); };
    const texto = (t, { fonte = helv, tamanho = 8, cor = preto, recuo = 0, depois = 2 } = {}) => {
      const linhas = quebrar(limpar(t), fonte, tamanho, COL - recuo);
      for (const l of linhas) {
        espaco(tamanho + 2);
        pagina.drawText(l, { x: x + recuo, y: y - tamanho, size: tamanho, font: fonte, color: cor });
        y -= tamanho + 2;
      }
      y -= depois;
    };
    const secao = (t) => { espaco(40); y -= 6; texto(t.toUpperCase(), { fonte: helvB, tamanho: 11, cor: ouro, depois: 4 }); };
    const item = (titulo, corpo, extra) => {
      espaco(30);
      texto(titulo, { fonte: helvB, tamanho: 9, depois: 1 });
      if (extra) texto(extra, { fonte: helvI, tamanho: 7.5, cor: cinza, depois: 1 });
      semMarkdown(corpo).split(/\n+/).filter((p) => p.trim()).forEach((p) => texto(p, { tamanho: 8, depois: 2 }));
      y -= 3;
    };

    nova();
    texto(limpar(estado.descricao.personagem || 'Personagem sem nome'), { fonte: helvB, tamanho: 16, depois: 2 });
    const linhaClasse = [ficha.raca && ficha.raca.nome, ficha.classe && `${ficha.rotuloClasses}${ficha.multiclasse ? `, personagem de ${ficha.nivel}º nível` : ''} (${ficha.patamar.toLowerCase()})`, ficha.origem && 'origem ' + ficha.origem.nome].filter(Boolean).join(' · ');
    texto(linhaClasse, { tamanho: 9, cor: cinza, depois: 8 });

    const dsc = estado.descricao;
    const campos = [['Idade', dsc.idade], ['Aparência', dsc.aparencia], ['Personalidade', dsc.personalidade], ['Histórico', dsc.historico], ['Objetivo', dsc.objetivo]].filter(([, v]) => v && String(v).trim());
    if (campos.length) { secao('Descrição'); campos.forEach(([k, v]) => item(k, String(v))); }

    if (ficha.raca) {
      secao('Raça: ' + ficha.raca.nome);
      texto(`${ficha.raca.atributos}. ${ficha.raca.fonte} p. ${ficha.raca.pagina}.`, { fonte: helvI, tamanho: 7.5, cor: cinza, depois: 4 });
      ficha.fontes.filter((f) => f.tipo === 'habilidade-raca' && f.chave !== 'raca.mutacoes').forEach((f) => item(f.nome, f.texto, `${f.livro} p. ${f.pagina}`));
      ficha.fontes.filter((f) => f.tipo === 'mutacao').forEach((f) => item('Mutação: ' + f.nome, f.texto, 'LB p. 23' + (f.nivelVaga > 1 ? ` · no lugar do poder de classe do ${f.nivelVaga}º nível` : '')));
    }
    // uma seção por classe; em multiclasse cada uma com o seu nível de classe (LB p. 25)
    ficha.classes.forEach(({ classe: c, nivel: nc }, i) => {
      const multi = ficha.multiclasse;
      const deC = multi ? ' de ' + c.nome.toLowerCase() : '';
      secao('Classe: ' + c.nome + (multi ? ` (${nc} níve${nc > 1 ? 'is' : 'l'})` : ''));
      const totais = `${ficha.pv} PV, ${ficha.pm} PM${ficha.rd ? ', RD ' + ficha.rd : ''}${ficha.conjurador ? ', magias até o ' + ficha.circuloMax + 'º círculo' : ''}`;
      const cab = i === 0
        ? `PV ${c.pv1} + Con (+${c.pvNivel} + Con por nível) · ${c.pmNivel} PM por nível. ${multi ? `${ficha.rotuloClasses}, personagem de ${ficha.nivel}º nível: ${totais}.` : `No ${ficha.nivel}º nível: ${totais}.`}`
        : `Multiclasse (LB p. 25): ${c.pvNivel} + Con PV por nível, inclusive no 1º nível desta classe · ${c.pmNivel} PM por nível, somados · sem as perícias e proficiências desta classe. Entrou no ${ficha.progressao.porNivel.indexOf(c.id)}º nível de personagem.`;
      texto(cab, { fonte: helvI, tamanho: 7.5, cor: cinza, depois: 4 });
      ficha.fontes.filter((f) => f.tipo === 'habilidade-classe' && f.classeId === c.id).forEach((f) => item(f.nome.replace('<Santo>', ficha.santo ? ficha.santo.nome : 'Santo'), (f.especialistas && f.especialistas.length ? `Perícias escolhidas: ${f.especialistas.map((p) => G.regras.nomePericia(p)).join(', ')}.\n` : f.resumo && nc > 1 ? `No ${nc}º nível${deC}: ${f.resumo}.\n` : '') + f.texto, `LB p. ${f.pagina}${f.desde > 1 ? ` · a partir do ${f.desde}º nível${deC}` : ''}`));
      if (c.id === 'clerigo' && ficha.santo) {
        const s = ficha.santo;
        item(s.nome, `Símbolo sagrado. ${s.simbolo}\nNorma. ${s.norma}\nPoder concedido. ${s.poderConcedido}`, `${s.fonte} p. ${s.pagina}`);
      }
      if (c.id === 'mago' && ficha.tradicao) {
        const t = ficha.tradicao;
        const el = estado.escolhas['tradicao:elemento'];
        item(t.nome + (el ? ` (${el})` : ''), `Preço da magia. ${t.preco}\nSegredo básico. ${t.segredoBasico}`, `${t.fonte} p. ${t.pagina}`);
      }
    });
    ficha.fontes.filter((f) => f.tipo === 'origem').forEach((f) => {
      secao('Origem: ' + f.nome);
      item('Benefício', f.texto, `LB p. ${f.pagina}`);
      const profMestre = f.efeitos.filter((x) => x.t === 'proficiencia' && x.doMestre).map((x) => G.regras.PROFICIENCIAS[x.v] || (d.catalogo[x.v] || {}).nome || x.v);
      if (profMestre.length) item('Proficiências do passado', `Concedidas pelo mestre (o livro não dá proficiências a esta origem): ${profMestre.join(', ').toLowerCase()}.`, 'decisão do mestre');
      if (f.chave === 'origem' && G.gerado.origens[estado.origem]) item('Itens', G.gerado.origens[estado.origem].itens);
    });
    if ((ficha.linhasAtaque || []).length) {
      secao('Ataques');
      texto('Teste de ataque · dano · crítico. As variações já somam o efeito na conta; a condição e o custo estão em cada uma.', { fonte: helvI, tamanho: 7.5, cor: cinza, depois: 4 });
      const linha = (l) => [l.testeTexto, l.dano, l.critico, l.alcance && l.alcance !== '—' ? 'alcance ' + l.alcance.toLowerCase() : '', l.custo].filter(Boolean).join(' · ');
      const corpoDe = (l) => [...(l.quando || []).map((q) => 'Quando: ' + q), ...(l.notas || [])].join('\n');
      ficha.ataques.forEach((at) => {
        item(at.nome, [linha(at), ...(at.notas || [])].join('\n'), 'arma');
        at.formas.forEach((v) => item('   + ' + v.nome, [linha(v), corpoDe(v)].filter(Boolean).join('\n'), `${v.livro} p. ${v.pagina}`));
      });
      (ficha.ataquesManuais || []).forEach((m) => item(m.nome, [linha(m), corpoDe(m)].filter(Boolean).join('\n'), m.livre ? 'escrito à mão' : 'montado'));
      (ficha.acoesExtras || []).forEach((x) => item(x.nome, x.texto, 'mais um ataque'));
    }
    if (ficha.poderes.length) {
      secao('Poderes');
      const GRUPO = { combate: 'Poder de combate', destino: 'Poder de destino', fabricacao: 'Poder de fabricação', magia: 'Poder de magia' };
      ficha.poderes.forEach((p) => item(p.nome, p.texto + (p.poder.preRequisito ? `\nPré-requisito: ${p.poder.preRequisito}.` : ''), `${p.poder.grupo === 'classe' ? 'Poder de ' + (d.classesPorId[p.classeId] || ficha.classe).nome.toLowerCase() : GRUPO[p.poder.grupo] || 'Poder'} · LB p. ${p.pagina} · ${p.nivelVaga ? 'escolhido no ' + p.nivelVaga + 'º nível' : 'de ' + p.de}`));
    }
    if (ficha.magias.length) {
      secao('Magias');
      ficha.magias.forEach((mg) => {
        const m = mg.magia;
        const stats = [['Execução', m.execucao], ['Alcance', m.alcance], ['Alvo', m.alvo], ['Área', m.area], ['Efeito', m.efeito], ['Duração', m.duracao], ['Resistência', m.resistencia]].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('; ');
        const aprim = (m.aprimoramentos || []).map((a) => (a.custo ? `• ${a.custo}: ` : '') + a.texto).join('\n');
        item(`${m.nome} (${m.circulo || 1}º círculo, ${m.escola || ''})`, [stats + '.', m.descricao, aprim].filter(Boolean).join('\n'), `${m.fonte} p. ${m.pagina} · ${mg.custo} PM · CD ${mg.cd} · de ${mg.de}`);
      });
    }
    secao('Equipamento');
    ficha.equipamento.itens.forEach((i) => {
      texto(`• ${i.nome}${i.qtd > 1 ? ' x' + i.qtd : ''} — ${dec(i.espacos || 0)} esp. (${i.origem}${i.valorTexto && i.possuido ? ', ' + i.valorTexto : ''})`, { tamanho: 8, depois: 1 });
      if (!i.usavel) return;
      const sub = (t) => texto(t, { fonte: helvI, tamanho: 7.5, cor: cinza, recuo: 8, depois: 1 });
      if (!i.emUso) { if (i.relatorio && i.relatorio.aplicados.length) sub('guardado: não conta na ficha enquanto não estiver em uso'); return; }
      if (i.foraDoLimite) sub(`passa do limite de ${ficha.limiteVestidos} itens vestidos: sem benefício (LB p. 97)`);
      if (i.relatorio && i.relatorio.aplicados.length) sub('na ficha: ' + i.relatorio.aplicados.join('; '));
      if (i.relatorio && i.relatorio.ignorados.length) sub(i.relatorio.ignorados.join('; '));
      if (i.categoria === 'arma' && i.mods && (i.mods.ataque || i.mods.dano)) sub(`no ataque: ${[i.mods.ataque ? `${i.mods.ataque > 0 ? '+' : ''}${i.mods.ataque} no teste` : '', i.mods.dano ? `${i.mods.dano > 0 ? '+' : ''}${i.mods.dano} no dano` : ''].filter(Boolean).join(', ')}`);
      const notas = [...(i.notas || []), ...((i.mods && i.mods.notas) || [])];
      if (notas.length) sub('também: ' + notas.join('; '));
    });
    texto(`Dinheiro: ${dec(ficha.equipamento.dinheiro)} PP · Carga ${dec(ficha.carga)}/${ficha.limiteCarga} · Itens vestidos ${ficha.vestidos}/${ficha.limiteVestidos}`, { fonte: helvB, tamanho: 8, depois: 4 });
    // itens mágicos e superiores: o texto do livro, porque os poderes ativados não viram número na ficha
    const especiais = ficha.equipamento.itens.filter((i) => i.possuido && (i.magico || (i.melhorias || []).length || i.mortifice || i.arcanium));
    if (especiais.length) {
      secao('Itens mágicos e superiores');
      especiais.forEach((i) => {
        const partes = [];
        if (i.magico) partes.push(i.magico.texto);
        (i.melhorias || []).map((id) => d.melhoriasPorId[id]).filter(Boolean).forEach((m) => partes.push(`${m.nome}. ${m.texto}`));
        const morte = i.mortifice ? d.melhoriasPorId[{ arma: 'ceifadora', armadura: 'mortalha', esoterico: 'necromagico' }[i.catMelhoria]] : null;
        if (morte) partes.push(`${morte.nome} (${i.mortifice}): ${(morte.criaturas[i.mortifice] || {}).resumo || ''}. ${morte.texto}`);
        if (i.arcanium) partes.push(`Arcanium.${i.arcanium.magia && d.magias[i.arcanium.magia] ? ` Magia contida: ${d.magias[i.arcanium.magia].nome}.` : ''} ${(d.textoArcanium && d.textoArcanium.texto.split('\n\n')[1]) || ''}`);
        const extra = i.magico ? `Item mágico · LB p. ${i.magico.pagina}` : `Item superior · LB p. 122${i.valorTexto ? ' · ' + i.valorTexto : ''}`;
        item(i.nome, partes.join('\n'), extra);
      });
    }
    if (ficha.avisos.length) {
      secao('Observações');
      ficha.avisos.forEach((a) => texto('• ' + a, { tamanho: 8, depois: 1 }));
    }
  }

  G.pdf = { gerarPDF, quebrar };
})(typeof window !== 'undefined' ? window : globalThis);
