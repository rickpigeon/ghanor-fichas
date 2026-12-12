/*
 * Mecânica de criação de personagem (1º ao 20º nível) de A Lenda de Ghanor RPG.
 * O texto das regras vem de gerado.js; aqui ficam só os efeitos que o app
 * calcula e as escolhas que cada raça, classe, origem e santo pede.
 *
 * Efeitos ({ t: tipo, ... }):
 *   atr a v            +v no atributo a
 *   pericia p v        +v na perícia p (coluna "outros")
 *   treino p           treinado na perícia p (origem repetida vira +2, LB p. 63)
 *   pv1 v              +v PV no 1º nível        pvNivel v   +v PV por nível
 *   pvNivelSeguinte v  +v PV por nível depois do 1º
 *   pvAtr a            soma o atributo a nos PV totais
 *   pm v               +v PM                    pmNivel v   +v PM por nível
 *   pmMeioNivel v      +v PM a cada dois níveis
 *   defesa v           +v na Defesa
 *   desloc v           +v m de deslocamento     deslocBase v  deslocamento base
 *   semReducaoArmadura deslocamento não cai por armadura/carga
 *   ataque v           +v em todos os testes de ataque
 *   danoCorpo v        +v no dano corpo a corpo
 *   resist v           +v em Fortitude, Reflexos e Vontade
 *   atrPericia p a     usa o atributo a na perícia p (em vez do normal)
 *   atrPericiaMax p a  pode usar a na perícia p (usa o maior)
 *   somaAtrPericia p a soma o atributo a na perícia p
 *   magia id atr       aprende a magia id (atributo-chave atr)
 *   sentido v          visão no escuro, visão na penumbra...
 *   tamanho v          vestidos v      carga v
 *   proficiencia v     marcial | exotica | pesada | escudo | <id de arma>
 *   armaBonus arma ataque dano
 *   arcosSimples / danoArco v / penalidadeMarcialExotica v
 *   cdArcana v         cdVontadeAtr a      atrMagiaArcana a
 *   defesaAtrLimitado a (Insolência)       defesaAtrAlternativo a (Autoconfiança)
 *   escudoBonus v      semReducaoArmaduraPesada   acuidade
 *   rd v               +v de redução de dano
 *   danoTodos v        +v em todas as rolagens de dano
 *   danoAtrLimitado a arma   soma o atributo a (limitado pelo nível) no dano
 *                      de armas leves/ágeis (arma: 'leveAgil') ou à distância ('distancia')
 *   criticoCorpo v     +v no multiplicador de crítico corpo a corpo e de arremesso
 *   pmAtr a            soma o atributo a nos PM
 *   defesaAtrPesada a  soma o atributo a na Defesa mesmo com armadura pesada
 *   magiasExtras v     +v magias conhecidas
 *   magiasForaLista v  até v magias conhecidas podem vir de outras listas
 *   cdMagiaFortalecida +1 na CD das magias (+2 com 4º círculo)
 *   cdMagias v         +v na CD de todas as magias (classe e concedidas)
 *   custoMagias v      –v PM no custo das magias; com escolas: [..] só nessas escolas, com magia: id só nessa;
 *                      cumulativo: true soma com as outras (Foco em Magia). Sem isso vale a maior redução
 *                      e nada custa menos de 1 PM (LB p. 183)
 *   limitePMAtr        soma o atributo-chave no limite de PM por magia (Magia Ilimitada)
 *   cargaAtr a         soma o atributo a no limite de carga (Inventário Organizado)
 *   meioEspacoQuarto   itens de meio espaço ocupam 1/4 de espaço (Inventário Organizado)
 *   armaCond alvo ...  bônus nos ataques de um tipo de arma: alvo = todas | disparo | duasMaos | alongada |
 *                      arremesso | exotica | umaMaoCorpo | natural; ataque, dano, danoAtr (soma o atributo no dano),
 *                      margem, ataqueSe/ataqueSeV (+ataque se tiver o efeito ataqueSe); nota = só texto no ataque
 *   saqueRapido        marca o poder Saque Rápido (Estilo de Arremesso pede)
 *
 * Condições que qualquer efeito pode ter (o motor descarta o efeito se não valer):
 *   semPesada: true    só sem armadura pesada
 *   soPesada: true     só com armadura pesada
 *   comArmadura: true  só vestindo armadura
 *   armadura: ref      só vestindo essa armadura
 */
(function (raiz) {
  const G = (raiz.GHANOR = raiz.GHANOR || {});

  const racas = {
    humano: {
      atributos: '+1 em três atributos diferentes',
      escolhas: [{ id: 'atributos', tipo: 'atributos', quantidade: 3, valor: 1, rotulo: '+1 em três atributos diferentes' }],
      habilidades: {
        versatil: { resumo: 'Treinado em 2 perícias à escolha (pode trocar 1 por um poder geral)', escolhas: [{ id: 'versatil', tipo: 'versatil' }] },
      },
    },
    anao: {
      atributos: 'Con +2, Int +1, Car –1',
      efeitos: [{ t: 'atr', a: 'con', v: 2 }, { t: 'atr', a: 'int', v: 1 }, { t: 'atr', a: 'car', v: -1 }],
      habilidades: {
        'busca-pela-perfeicao': { resumo: '+2 em Ofício; treinado, fabrica itens superiores com 1 melhoria', efeitos: [{ t: 'pericia', p: 'oficio', v: 2 }] },
        'devagar-e-sempre': { resumo: 'Deslocamento 6m, não reduzido por armadura ou carga', efeitos: [{ t: 'deslocBase', v: 6 }, { t: 'semReducaoArmadura' }] },
        'moldado-nas-rochas': { resumo: 'Visão no escuro e +1 PV por nível', efeitos: [{ t: 'sentido', v: 'visão no escuro' }, { t: 'pvNivel', v: 1 }] },
      },
    },
    elfo: {
      atributos: 'Sab +2, Des +1, Con –1',
      efeitos: [{ t: 'atr', a: 'sab', v: 2 }, { t: 'atr', a: 'des', v: 1 }, { t: 'atr', a: 'con', v: -1 }],
      habilidades: {
        'armas-da-floresta': { resumo: 'Arcos são armas simples; +2 no dano com arcos', efeitos: [{ t: 'arcosSimples' }, { t: 'danoArco', v: 2 }] },
        'magia-antiga': { resumo: '+1 PM por nível; Sab em Misticismo e magias arcanas', efeitos: [{ t: 'pmNivel', v: 1 }, { t: 'atrPericia', p: 'misticismo', a: 'sab' }, { t: 'atrMagiaArcana', a: 'sab' }] },
        'passo-leve': { resumo: '+2 em Furtividade, deslocamento 12m', efeitos: [{ t: 'pericia', p: 'furtividade', v: 2 }, { t: 'deslocBase', v: 12 }] },
        'sentidos-elficos': { resumo: 'Visão na penumbra e +2 em Percepção', efeitos: [{ t: 'sentido', v: 'visão na penumbra' }, { t: 'pericia', p: 'percepcao', v: 2 }] },
        'sentimentos-conflitantes': { resumo: '–5 em Diplomacia e Vontade (turlin anula por 1 cena)', efeitos: [{ t: 'pericia', p: 'diplomacia', v: -5 }, { t: 'pericia', p: 'vontade', v: -5 }] },
      },
    },
    gigante: {
      atributos: 'For +3, Con +2, Int –2, Sab –1, Car –1',
      efeitos: [{ t: 'atr', a: 'for', v: 3 }, { t: 'atr', a: 'con', v: 2 }, { t: 'atr', a: 'int', v: -2 }, { t: 'atr', a: 'sab', v: -1 }, { t: 'atr', a: 'car', v: -1 }],
      habilidades: {
        // tamanho Grande: –2 em Furtividade e +2 em manobras (Tabela 1-17, LB p. 71)
        grandao: { resumo: 'Tamanho Grande (–2 em Furtividade, +2 em manobras); soma For nos PV; armas normais ou aumentadas', efeitos: [{ t: 'tamanho', v: 'Grande' }, { t: 'pvAtr', a: 'for' }, { t: 'pericia', p: 'furtividade', v: -2 }] },
        primitivo: { resumo: '–5 em Diplomacia, Intuição, Ofício e ataques com armas marciais/exóticas', efeitos: [{ t: 'pericia', p: 'diplomacia', v: -5 }, { t: 'pericia', p: 'intuicao', v: -5 }, { t: 'pericia', p: 'oficio', v: -5 }, { t: 'penalidadeMarcialExotica', v: -5 }] },
      },
    },
    hobgoblin: {
      atributos: 'For +1, Des +1, Con +1, Car –1',
      efeitos: [{ t: 'atr', a: 'for', v: 1 }, { t: 'atr', a: 'des', v: 1 }, { t: 'atr', a: 'con', v: 1 }, { t: 'atr', a: 'car', v: -1 }],
      habilidades: {
        'couro-duro': { resumo: 'Redução de dano igual à Con (limitada pelo nível)', rd: 'con' },
        'dependencia-de-lideranca': { resumo: 'Nunca age antes do líder; –1 em perícias longe dele' },
        militarista: { resumo: 'Um poder de combate à escolha', escolhas: [{ id: 'poder', tipo: 'poder', grupo: 'combate', rotulo: 'Poder de combate (Militarista)' }] },
        'natureza-bestial': { resumo: 'Visão no escuro; Con em Intimidação', efeitos: [{ t: 'sentido', v: 'visão no escuro' }, { t: 'atrPericia', p: 'intimidacao', a: 'con' }] },
      },
    },
    'meio-elfo': {
      atributos: 'Car +2, +1 em outro atributo',
      efeitos: [{ t: 'atr', a: 'car', v: 2 }],
      escolhas: [{ id: 'atributos', tipo: 'atributos', quantidade: 1, valor: 1, excluir: ['car'], rotulo: '+1 em outro atributo' }],
      habilidades: {
        'longa-infancia': { resumo: 'Origem adicional (só o benefício, sem os itens)', escolhas: [{ id: 'origem', tipo: 'origemExtra' }] },
        'sentidos-ancestrais': { resumo: 'Visão na penumbra; +2 em Intuição e Percepção', efeitos: [{ t: 'sentido', v: 'visão na penumbra' }, { t: 'pericia', p: 'intuicao', v: 2 }, { t: 'pericia', p: 'percepcao', v: 2 }] },
      },
    },
    aberrante: {
      atributos: 'Car –2 (e mutações)',
      efeitos: [{ t: 'atr', a: 'car', v: -2 }],
      habilidades: {
        mutacoes: { resumo: 'Quatro mutações; pode trocar poderes de classe por novas', escolhas: [{ id: 'mutacoes', tipo: 'mutacoes', quantidade: 4, rotulo: 'Escolha 4 mutações' }] },
      },
      mutacoes: {
        ascetico: { resumo: '+1 em Sab e +3 PM', efeitos: [{ t: 'atr', a: 'sab', v: 1 }, { t: 'pm', v: 3 }] },
        'couro-rochoso': { resumo: '+2 na Defesa', efeitos: [{ t: 'defesa', v: 2 }] },
        'magia-bizarra': { resumo: 'Lança uma magia arcana de 1º círculo', escolhas: [{ id: 'magia', tipo: 'magia', circulo: 1, tipoMagia: 'arcana', atributos: ['int', 'car'], rotulo: 'Magia Bizarra: magia arcana de 1º círculo' }] },
        metamorfose: { resumo: 'Lança Disfarce Ilusório (Car)', efeitos: [{ t: 'magia', id: 'disfarce-ilusorio', atr: 'car' }] },
        mordida: { resumo: 'Mordida 1d6, x2, perfuração; 1 PM para ataque extra ao agredir', arma: { nome: 'Mordida', dano: '1d6', critico: 'x2', tipo: 'Perfuração', proposito: 'corpo', empunhadura: 'natural', proficiencia: 'natural', espacos: 0 } },
        musculoso: { resumo: '+1 em For e +5 de carga', efeitos: [{ t: 'atr', a: 'for', v: 1 }, { t: 'carga', v: 5 }] },
        resistente: { resumo: '+1 em Con e resistência a magia +2', efeitos: [{ t: 'atr', a: 'con', v: 1 }] },
        'sentidos-agucados': { resumo: 'Visão no escuro e +2 em Percepção', efeitos: [{ t: 'sentido', v: 'visão no escuro' }, { t: 'pericia', p: 'percepcao', v: 2 }] },
        veloz: { resumo: '+1 em Des e +3m de deslocamento', efeitos: [{ t: 'atr', a: 'des', v: 1 }, { t: 'desloc', v: 3 }] },
        venenoso: { resumo: 'Resistência a veneno +5; 1 PM envenena a arma (1d12 PV)' },
      },
    },
    cambionte: {
      atributos: 'Int +2, Car +2',
      efeitos: [{ t: 'atr', a: 'int', v: 2 }, { t: 'atr', a: 'car', v: 2 }],
      habilidades: {
        'lingua-perfida': { resumo: 'Lança Enfeitiçar (Car)', efeitos: [{ t: 'magia', id: 'enfeiticar', atr: 'car' }] },
        estigma: { resumo: 'NPCs começam uma atitude pior; +2 em Intimidação e Intuição', efeitos: [{ t: 'pericia', p: 'intimidacao', v: 2 }, { t: 'pericia', p: 'intuicao', v: 2 }] },
        'sangue-infernal': { resumo: 'Tipo espírito; visão no escuro', efeitos: [{ t: 'sentido', v: 'visão no escuro' }] },
      },
    },
    nefilim: {
      atributos: 'Sab +2, Car +2',
      efeitos: [{ t: 'atr', a: 'sab', v: 2 }, { t: 'atr', a: 'car', v: 2 }],
      habilidades: {
        obstinacao: { resumo: '+2 em testes de resistência', efeitos: [{ t: 'resist', v: 2 }] },
        'presenca-sagrada': { resumo: 'Lança Arma Espiritual (Sab)', efeitos: [{ t: 'magia', id: 'arma-espiritual', atr: 'sab' }] },
        'sangue-celestial': { resumo: 'Tipo espírito; visão no escuro', efeitos: [{ t: 'sentido', v: 'visão no escuro' }] },
      },
    },
  };

  /*
   * Classes. Perícias: texto das páginas de classe (LB p. 26–62).
   * habilidades: { id: { desde, resumo, efeitos, escolhas, item } } segue as
   * Tabelas 1-5 a 1-15. resumo, efeitos, escolhas e item podem ser funções
   * (n, E): n é o nível e E as escolhas do estado. "poder: true" marca a
   * habilidade "Poder de <classe>", que vira uma vaga por nível no passo Poderes.
   */
  const passos = (n, desde, cada) => Math.floor((n - desde) / cada);
  const TERRENOS = ['ártico', 'colina', 'deserto', 'floresta', 'montanha', 'pântano', 'planície', 'subterrâneo', 'urbano'];
  const poderDe = (nome) => ({ desde: 2, poder: true, resumo: `Um poder de ${nome} por nível, a partir do 2º` });
  const evasao = { desde: 2, resumo: 'Reflexos que reduz o dano à metade: se passar, não sofre dano (sem armadura pesada)' };
  const evasaoAprimorada = { desde: 10, resumo: 'Reflexos que reduz o dano à metade: passou, nenhum dano; falhou, metade (sem armadura pesada)' };
  const magiasAte = (lista, atr) => (n, E, c) => `Magias ${lista} até o ${c}º círculo (${atr})`;

  const classes = {
    barbaro: {
      atributo: 'For', pv1: 24, pvNivel: 6, pmNivel: 3,
      fixas: ['Fortitude', 'Luta'], quantidade: 4,
      lista: 'Adestramento, Atletismo, Cavalgar, Iniciativa, Intimidação, Ofício, Percepção, Pontaria, Sobrevivência, Vontade',
      proficiencias: ['marcial', 'escudo'],
      habilidades: {
        furia: { desde: 1, resumo: (n) => `2 PM: +2 em ataques e dano corpo a corpo; +1 PM por +1, até +${2 + passos(n, 1, 5)}${n >= 20 ? ' (dobrado pela Fúria Titânica)' : ''}; sem ações de calma` },
        'poder-de-barbaro': poderDe('bárbaro'),
        'instinto-selvagem': {
          desde: 3,
          resumo: (n) => `+${1 + passos(n, 3, 6)} em rolagens de dano, Percepção e Reflexos`,
          efeitos: (n) => { const v = 1 + passos(n, 3, 6); return [{ t: 'danoTodos', v }, { t: 'pericia', p: 'percepcao', v }, { t: 'pericia', p: 'reflexos', v }]; },
        },
        'reducao-de-dano': { desde: 5, resumo: (n) => `Redução de dano ${Math.min(10, 2 + 2 * passos(n, 5, 3))}`, efeitos: (n) => [{ t: 'rd', v: Math.min(10, 2 + 2 * passos(n, 5, 3)) }] },
        'furia-titanica': { desde: 20, resumo: 'O bônus da Fúria em ataque e dano é dobrado' },
      },
    },
    bardo: {
      atributo: 'Car', pv1: 12, pvNivel: 3, pmNivel: 4,
      fixas: ['Atuação', 'Reflexos'], quantidade: 6,
      lista: 'Acrobacia, Cavalgar, Conhecimento, Diplomacia, Enganação, Furtividade, Iniciativa, Intuição, Investigação, Ladinagem, Luta, Misticismo, Nobreza, Percepção, Pontaria, Religião, Vontade',
      proficiencias: ['marcial'],
      magias: { lista: 'bardo', tipo: 'arcana', atributo: 'car', iniciais: 2, aprende: 'par', circulos: [1, 6, 10, 14], armaduraLeve: true },
      habilidades: {
        inspiracao: { desde: 1, resumo: (n) => `Padrão + 2 PM: você e aliados em alcance curto +1 em perícias (cena); +2 PM por +1, até +${1 + passos(n, 1, 4)}` },
        magias: { desde: 1, resumo: (n, E, c) => `Magias de bardo até o ${c}º círculo (Car); arcanas, sem teste de armadura leve` },
        'poder-de-bardo': poderDe('bardo'),
        ecletico: { desde: 2, resumo: '1 PM: recebe os benefícios de treinado numa perícia por um teste' },
        'artista-completo': { desde: 20, resumo: 'Inspiração como ação livre; sob ela, habilidades de bardo custam metade dos PM' },
      },
    },
    bucaneiro: {
      atributo: 'Des', pv1: 16, pvNivel: 4, pmNivel: 3,
      fixas: ['Reflexos'], ou: [['Luta', 'Pontaria']], quantidade: 4,
      lista: 'Acrobacia, Atletismo, Atuação, Enganação, Fortitude, Furtividade, Iniciativa, Intimidação, Luta, Ofício, Percepção, Pontaria',
      proficiencias: ['marcial'],
      habilidades: {
        audacia: { desde: 1, resumo: '2 PM: soma Car num teste de perícia (não em ataques)' },
        insolencia: { desde: 1, resumo: 'Soma Car na Defesa (limitado pelo nível; sem armadura pesada)', efeitos: [{ t: 'defesaAtrLimitado', a: 'car' }] },
        evasao,
        'poder-de-bucaneiro': poderDe('bucaneiro'),
        'esquiva-sagaz': {
          desde: 3,
          resumo: (n) => `+${1 + passos(n, 3, 4)} na Defesa e em Reflexos (sem armadura pesada)`,
          efeitos: (n) => { const v = 1 + passos(n, 3, 4); return [{ t: 'defesa', v, semPesada: true }, { t: 'pericia', p: 'reflexos', v, semPesada: true }]; },
        },
        panache: { desde: 5, resumo: 'Recupera 1 PM ao fazer um acerto crítico ou levar um inimigo a 0 PV' },
        'evasao-aprimorada': evasaoAprimorada,
        'sorte-dos-ousados': { desde: 20, resumo: '5 PM: rola de novo um teste; 11 ou mais conta como 20 natural' },
      },
    },
    cacador: {
      atributo: 'For ou Des', pv1: 16, pvNivel: 4, pmNivel: 4,
      fixas: ['Sobrevivência'], ou: [['Luta', 'Pontaria']], quantidade: 6,
      lista: 'Adestramento, Atletismo, Cavalgar, Cura, Fortitude, Furtividade, Iniciativa, Investigação, Luta, Ofício, Percepção, Pontaria, Reflexos',
      proficiencias: ['marcial', 'escudo'],
      habilidades: {
        'marca-da-presa': { desde: 1, resumo: (n) => `Movimento + 1 PM: +1d4 no dano contra uma criatura (cena); +1 PM por passo, até +${['1d4', '1d8', '1d12', '2d8', '2d10'][Math.min(4, passos(n, 1, 4))]}` },
        rastreador: { desde: 1, resumo: '+2 em Sobrevivência; rastreia com o deslocamento normal', efeitos: [{ t: 'pericia', p: 'sobrevivencia', v: 2 }] },
        'poder-de-cacador': poderDe('caçador'),
        explorador: {
          desde: 3,
          escolhas: (n) => [3, 7, 11, 15, 19].filter((k) => k <= n).map((k) => ({ id: 'terreno' + k, tipo: 'opcao', opcoes: TERRENOS, rotulo: `Explorador, ${k}º nível: ${k === 3 ? 'terreno' : 'terreno novo ou +2 num já escolhido'}` })),
          resumo: (n, E) => {
            const cont = {};
            [3, 7, 11, 15, 19].filter((k) => k <= n).forEach((k) => { const t = E['classe.explorador:terreno' + k]; if (t) cont[t] = (cont[t] || 0) + 1; });
            const lista = Object.entries(cont).map(([t, q]) => t + (q > 1 ? ` +${2 * (q - 1)}` : '')).join(', ');
            return `Soma Sab (mín. +1) na Defesa e em Acrobacia, Atletismo, Furtividade, Percepção e Sobrevivência em: ${lista || 'terrenos a escolher'}`;
          },
        },
        'caminho-do-explorador': { desde: 5, resumo: 'Nos terrenos de Explorador, ignora terreno difícil e a CD para rastreá-lo sobe +10' },
        'mestre-cacador': { desde: 20, resumo: 'Marca da Presa como ação livre; 5 PM: +2 na margem de ameaça; recupera 5 PM ao derrubar a presa' },
      },
    },
    cavaleiro: {
      atributo: 'For', pv1: 20, pvNivel: 5, pmNivel: 3,
      fixas: ['Fortitude', 'Luta'], quantidade: 2,
      lista: 'Adestramento, Atletismo, Cavalgar, Diplomacia, Guerra, Iniciativa, Intimidação, Nobreza, Percepção, Vontade',
      proficiencias: ['marcial', 'pesada', 'escudo'],
      habilidades: {
        'codigo-de-honra': { desde: 1, resumo: 'Não ataca pelas costas, caídos, desprevenidos ou indefesos' },
        baluarte: { desde: 1, resumo: (n) => `1 PM: +2 na Defesa e resistências até seu próximo turno; +1 PM por +2, até +${2 + 2 * passos(n, 1, 4)}${n >= 15 ? '; +5 PM: aliados em alcance curto' : n >= 7 ? '; +2 PM: aliados adjacentes' : ''}` },
        duelo: { desde: 2, resumo: (n) => `2 PM: +2 em ataque e dano contra um oponente (cena); +1 PM por +1, até +${2 + passos(n, 2, 5)}` },
        'poder-de-cavaleiro': poderDe('cavaleiro'),
        'caminho-do-cavaleiro': {
          desde: 5,
          escolhas: [{ id: 'caminho', tipo: 'opcao', opcoes: ['bastião', 'montaria'], rotulo: 'Caminho do Cavaleiro' }],
          resumo: (n, E) => {
            const v = E['classe.caminho-do-cavaleiro:caminho'];
            if (v === 'bastião') return 'Bastião: RD 5 usando armadura pesada';
            if (v === 'montaria') return `Montaria: cavalo de guerra ${n >= 11 ? 'mestre' : 'veterano'}, com +5 em Adestramento e Cavalgar com ele`;
            return 'Escolha entre Bastião e Montaria';
          },
          efeitos: (n, E) => (E['classe.caminho-do-cavaleiro:caminho'] === 'bastião' ? [{ t: 'rd', v: 5, soPesada: true }] : []),
          item: (n, E) => (E['classe.caminho-do-cavaleiro:caminho'] === 'montaria' ? { nome: `Cavalo de guerra ${n >= 11 ? 'mestre' : 'veterano'} (Montaria)`, espacos: 0 } : null),
        },
        resoluto: { desde: 11, resumo: '1 PM: refaz com +5 um teste de resistência contra uma condição' },
        'bravura-final': { desde: 20, resumo: '3 PM: continua consciente e de pé com 0 PV ou menos (sustentada)' },
      },
    },
    clerigo: {
      atributo: 'Sab', pv1: 16, pvNivel: 4, pmNivel: 5,
      fixas: ['Religião', 'Vontade'], quantidade: 2,
      lista: 'Conhecimento, Cura, Diplomacia, Fortitude, Iniciativa, Intuição, Luta, Misticismo, Nobreza, Ofício, Percepção',
      proficiencias: ['pesada', 'escudo'],
      magias: { lista: 'santo', tipo: 'divina', atributo: 'sab', iniciais: 3, aprende: 'todo', circulos: [1, 5, 9, 13, 17] },
      escolhas: [{ id: 'santo', tipo: 'santo', rotulo: 'Santo' }],
      habilidades: {
        'devoto-de-santo': { desde: 1, resumo: 'segue a norma do santo; lista de magias e poder concedido dele' },
        magias: { desde: 1, resumo: magiasAte('do santo', 'Sab') },
        'poder-de-clerigo': poderDe('clérigo'),
        santidade: { desde: 20, resumo: 'Ação completa + 15 PM: lança três magias do santo como ação livre, sem gastar PM' },
      },
    },
    druida: {
      atributo: 'Sab', pv1: 16, pvNivel: 4, pmNivel: 3,
      fixas: ['Sobrevivência', 'Vontade'], quantidade: 4,
      lista: 'Adestramento, Atletismo, Cavalgar, Conhecimento, Cura, Fortitude, Iniciativa, Intuição, Luta, Misticismo, Ofício, Percepção, Pontaria, Religião',
      proficiencias: ['escudo'],
      magias: { lista: 'druida', tipo: 'divina', atributo: 'sab', iniciais: 2, aprende: 'par', circulos: [1, 6, 10, 14] },
      armadurasPermitidas: ['armadura-acolchoada', 'armadura-de-couro', 'gibao-de-peles', 'escudo-leve'],
      habilidades: {
        'devoto-da-natureza': { desde: 1, resumo: 'Ao relento descansa confortável; só armaduras e escudos sem metal' },
        'empatia-selvagem': { desde: 1, resumo: 'Usa Adestramento com animais para mudar atitude e persuadir' },
        magias: { desde: 1, resumo: magiasAte('de druida', 'Sab') },
        'caminho-dos-ermos': { desde: 2, resumo: 'Em terreno natural, ignora terreno difícil e a CD para rastreá-lo sobe +10' },
        'poder-de-druida': poderDe('druida'),
        'forca-da-natureza': { desde: 20, resumo: 'Magias custam –2 PM e têm +2 na CD (dobra em terreno natural)', efeitos: [{ t: 'cdMagias', v: 2 }, { t: 'custoMagias', v: 2 }] },
      },
      nota: 'A Tabela 1-3 diz 5 PM por nível; a página da classe (p. 45) diz 3. O app usa 3.',
    },
    ladino: {
      atributo: 'Des', pv1: 12, pvNivel: 3, pmNivel: 4,
      fixas: ['Ladinagem', 'Reflexos'], quantidade: 8,
      lista: 'Acrobacia, Atletismo, Atuação, Cavalgar, Conhecimento, Diplomacia, Enganação, Furtividade, Iniciativa, Intimidação, Intuição, Investigação, Luta, Ofício, Percepção, Pontaria',
      proficiencias: [],
      escolhas: [{ id: 'especialista', tipo: 'especialista', rotulo: 'Especialista: perícias (quantidade = Int)' }],
      habilidades: {
        'ataque-furtivo': { desde: 1, resumo: (n) => `+${Math.ceil(n / 2)}d6 de dano contra desprevenidos ou flanqueados, 1/rodada` },
        especialista: { desde: 1, resumo: '1 PM: dobra o treino numa perícia escolhida' },
        evasao,
        'poder-de-ladino': poderDe('ladino'),
        'esquiva-sobrenatural': { desde: 4, resumo: 'Nunca fica surpreendido' },
        'olhos-nas-costas': { desde: 8, resumo: 'Não pode ser flanqueado' },
        'evasao-aprimorada': evasaoAprimorada,
        'a-pessoa-certa-para-o-trabalho': { desde: 20, resumo: '5 PM: +10 num ataque furtivo ou numa perícia de ladino' },
      },
      nota: 'A Tabela 1-3 diz 3 PM por nível; a página da classe (p. 49) diz 4. O app usa 4.',
    },
    mago: {
      atributo: 'Int', pv1: 8, pvNivel: 2, pmNivel: 5,
      fixas: ['Misticismo', 'Vontade'], quantidade: 2,
      lista: 'Conhecimento, Diplomacia, Enganação, Guerra, Iniciativa, Intimidação, Intuição, Investigação, Nobreza, Ofício, Percepção',
      proficiencias: [],
      semArmadura: true,
      magias: { lista: 'tradicao', tipo: 'arcana', atributo: 'int', iniciais: 3, aprende: 'todo', circulos: [1, 5, 9, 13, 17] },
      escolhas: [{ id: 'tradicao', tipo: 'tradicao', rotulo: 'Tradição arcana' }],
      habilidades: {
        magias: { desde: 1, resumo: magiasAte('da tradição', 'Int') },
        'poder-de-mago': poderDe('mago'),
        'alta-arcana': { desde: 20, resumo: 'Magias de mago custam metade dos PM' },
      },
      nota: 'A Tabela 1-3 diz 6 PM por nível; a página da classe (p. 53) diz 5. O app usa 5.',
    },
    nobre: {
      atributo: 'Car', pv1: 16, pvNivel: 4, pmNivel: 4,
      fixas: ['Vontade'], ou: [['Diplomacia', 'Intimidação']], quantidade: 4,
      lista: 'Adestramento, Atuação, Cavalgar, Conhecimento, Diplomacia, Enganação, Fortitude, Guerra, Iniciativa, Intimidação, Intuição, Investigação, Luta, Nobreza, Ofício, Percepção, Pontaria',
      proficiencias: ['marcial', 'pesada', 'escudo'],
      escolhas: [{ id: 'espolio', tipo: 'itemLivre', limitePP: 2000, rotulo: 'Espólio: um item de até 2.000 PP' }],
      habilidades: {
        autoconfianca: { desde: 1, resumo: 'Car em vez de Des na Defesa (não com armadura pesada)', efeitos: [{ t: 'defesaAtrAlternativo', a: 'car' }] },
        espolio: { desde: 1, resumo: 'Um item à escolha de até 2.000 PP' },
        orgulho: { desde: 1, resumo: 'Gasta PM (até Car) num teste de perícia: +2 por PM' },
        'palavras-afiadas': { desde: 2, resumo: (n) => `Padrão + 1 PM: Diplomacia ou Intimidação contra Vontade, 2d6 de dano psíquico não letal; +1 PM por +2d6, até ${2 + 2 * passos(n, 2, 4)}d6` },
        'poder-de-nobre': poderDe('nobre'),
        riqueza: { desde: 3, resumo: '1/aventura: teste de Car + nível de nobre; recebe o resultado em PO' },
        'gritar-ordens': { desde: 4, resumo: 'PM até seu Car: aliados em alcance curto somam o gasto em perícias até seu próximo turno' },
        'presenca-aristocratica': { desde: 5, resumo: '2 PM: quem tenta machucá-lo faz Vontade (CD Car) ou perde a ação' },
        realeza: { desde: 20, resumo: '+5 na CD da Presença Aristocrática; quem falha por 10 luta ao seu lado' },
      },
    },
    soldado: {
      atributo: 'For ou Des', pv1: 20, pvNivel: 5, pmNivel: 3,
      fixas: ['Fortitude'], ou: [['Luta', 'Pontaria']], quantidade: 2,
      lista: 'Adestramento, Atletismo, Cavalgar, Guerra, Iniciativa, Intimidação, Luta, Ofício, Percepção, Pontaria, Reflexos',
      proficiencias: ['marcial', 'escudo'],
      habilidades: {
        'ataque-disciplinado': { desde: 1, resumo: (n) => `1 PM: rola dois dados no ataque; se acertar, +1d6 de dano (+1 PM por dado, até +${1 + passos(n, 1, 4)}d6)` },
        'poder-de-soldado': poderDe('soldado'),
        'estrategia-de-defesa': {
          desde: 3,
          escolhas: [{ id: 'estrategia', tipo: 'opcao', opcoes: ['infantaria leve', 'tropa de choque'], rotulo: 'Estratégia de Defesa' }],
          resumo: (n, E) => {
            const v = 2 + 2 * passos(n, 3, 4);
            const e = E['classe.estrategia-de-defesa:estrategia'];
            if (e === 'infantaria leve') return `Infantaria Leve: +${v} na Defesa (sem armadura pesada)`;
            if (e === 'tropa de choque') return `Tropa de Choque: proficiência com armaduras pesadas e RD ${v} usando armadura pesada`;
            return 'Escolha entre Infantaria Leve e Tropa de Choque';
          },
          efeitos: (n, E) => {
            const v = 2 + 2 * passos(n, 3, 4);
            const e = E['classe.estrategia-de-defesa:estrategia'];
            if (e === 'infantaria leve') return [{ t: 'defesa', v, semPesada: true }];
            if (e === 'tropa de choque') return [{ t: 'proficiencia', v: 'pesada' }, { t: 'rd', v, soPesada: true }];
            return [];
          },
        },
        'ataque-extra': { desde: 6, resumo: '2 PM: um ataque adicional ao usar a ação agredir, 1/rodada' },
        'supremacia-marcial': { desde: 10, resumo: '+2 PM temporários ao levar um inimigo a 0 PV (até seu nível por cena)' },
        'mestre-da-batalha': { desde: 20, resumo: 'O dano do Ataque Disciplinado multiplica no crítico e cura você' },
      },
    },
  };

  const santos = {
    'santa-crysnia': { resumo: 'Aprende Compreensão; abjuração e adivinhação custam –1 PM', efeitos: [{ t: 'magia', id: 'compreensao', atr: 'sab' }, { t: 'custoMagias', v: 1, escolas: ['Abjuração', 'Adivinhação'] }] },
    'santa-imuen': { resumo: 'Soma Sab em Furtividade; desprevenidos –2 contra suas magias divinas', efeitos: [{ t: 'somaAtrPericia', p: 'furtividade', a: 'sab' }], semArmaduraPesada: true },
    'santo-otto': { resumo: 'Soma Sab em Diplomacia; Car na CD de magias de Vontade', efeitos: [{ t: 'somaAtrPericia', p: 'diplomacia', a: 'sab' }, { t: 'cdVontadeAtr', a: 'car' }] },
    'sao-arnaldo': { resumo: 'Aprende Abençoar Alimentos; soma Car nas curas', efeitos: [{ t: 'magia', id: 'abencoar-alimentos', atr: 'sab' }], semCortePerfuracao: true },
    'sao-theodric': { resumo: 'Proficiência e +1 em ataque e dano com espada longa', efeitos: [{ t: 'proficiencia', v: 'espada-longa' }, { t: 'armaBonus', arma: 'espada-longa', ataque: 1, dano: 1 }] },
    'santa-cyrilla': { resumo: 'Padrão + 1 PM: cria água ou comida (5 PV e 1 PM temporários)' },
    'santa-lara': { resumo: 'Imunidade a medo' },
    'sao-n': { resumo: '2 PM: imune a efeitos que prejudiquem o movimento por 1 rodada', semArmaduraPesada: true },
    'sao-ruff': { resumo: 'Proficiência e +1 em ataque e dano com martelo de batalha; Terremoto 1/aventura', efeitos: [{ t: 'proficiencia', v: 'martelo-de-batalha' }, { t: 'armaBonus', arma: 'martelo-de-batalha', ataque: 1, dano: 1 }] },
  };

  const tradicoes = {
    abissal: { resumo: 'Imune a medo; 1 PM: aura nefasta (inimigos –2 em resistências)' },
    elemental: { resumo: 'RD 5 contra o tipo escolhido; +1 na CD das magias desse tipo', escolhas: [{ id: 'elemento', tipo: 'opcao', opcoes: ['ácido', 'eletricidade', 'fogo', 'frio'], rotulo: 'Tipo de dano da tradição' }] },
    // segredo básico: uma magia a mais no início e mais uma de cada círculo novo (LB p. 55)
    erudita: { resumo: '+1 magia no início e +1 a cada círculo novo; só lança magias memorizadas', magiasExtras: 'circulo' },
    onirica: { resumo: 'Movimento + 1 PM: aura onírica (+2 na CD de magias de Vontade)' },
    rustica: { resumo: 'Usa até dois catalisadores por magia; precisa do fetiche' },
    primal: { resumo: '+1 PM: +2 na CD da magia (+2 PM: +4 contra humanoides)' },
  };

  /*
   * Origens: efeitos do benefício + itens. Itens:
   *   { ref }             item do catálogo (gerado.js), com qtd opcional
   *   { nome, espacos }   item fora do catálogo
   *   { arma: ref, nome } arma com as estatísticas de outra
   *   { escolha: 'arma', filtro: { proficiencia, proposito }, rotulo }
   *   { livre: true, limitePP, rotulo }  item livre (texto ou catálogo até o limite)
   *   { dinheiro: '2d6' }
   *   { alternativa: [[...], [...]], rotulo }
   */
  const origens = {
    acolito: { resumo: 'Treinado em Religião; +1 PM por nível; hospedagem grátis em templos', efeitos: [{ t: 'treino', p: 'religiao' }, { t: 'pmNivel', v: 1 }], itens: [{ ref: 'essencia-de-mana' }, { ref: 'simbolo-sagrado' }] },
    'ajudante-de-curandeiro': { resumo: 'Treinado em Cura; suas curas recuperam +1 PV por dado', efeitos: [{ t: 'treino', p: 'cura' }], itens: [{ ref: 'balsamo-restaurador', qtd: 2 }, { ref: 'maleta-de-medicamentos' }] },
    'ajudante-de-mercador': { resumo: 'Treinado em Diplomacia; +1 no limite de itens vestidos', efeitos: [{ t: 'treino', p: 'diplomacia' }, { t: 'vestidos', v: 1 }], itens: [{ nome: 'Burro de carga', espacos: 0 }, { nome: 'Mercadorias para vender (preço de venda 100 PP)', espacos: 10 }] },
    'amigo-dos-animais': { resumo: 'Treinado em Adestramento; animal de estimação parceiro', efeitos: [{ t: 'treino', p: 'adestramento' }], escolhas: [{ id: 'parceiro', tipo: 'opcao', opcoes: ['ajudante', 'fortão', 'guardião', 'perseguidor'], rotulo: 'Tipo do animal de estimação (parceiro iniciante)' }], itens: [{ nome: 'Animal de estimação (parceiro iniciante, não conta no limite)', espacos: 0, deEscolha: 'parceiro' }] },
    // proficiências: o livro não dá nenhuma (LB p. 64); a escolha é opcional, para o mestre que decidir que o treinamento esquecido as inclui
    amnesico: { resumo: 'Treinado em duas perícias à escolha do mestre; pode lembrar do passado', escolhas: [{ id: 'pericias', tipo: 'pericias', quantidade: 2, rotulo: 'Duas perícias (escolha do mestre)' }, { id: 'proficiencias', tipo: 'proficiencias', opcional: true, rotulo: 'Proficiências do passado (opcional, se o mestre conceder)' }], itens: [{ livre: true, limitePP: 100, rotulo: 'Item à escolha do mestre (até 100 PP)' }] },
    'aprendiz-de-alquimista': { resumo: 'Treinado em Ofício (alquimista); rola um dado extra com itens alquímicos', efeitos: [{ t: 'treino', p: 'oficio:alquimista' }], itens: [{ ref: 'acido', qtd: 2 }, { ref: 'fogo-alquimico', qtd: 2 }, { ref: 'instrumentos-de-oficio', nome: 'Instrumentos de alquimista' }] },
    'aprendiz-de-artesao': { resumo: 'Treinado em Ofício (à escolha); fabrica pagando 1/5 do preço', escolhas: [{ id: 'oficio', tipo: 'oficio', rotulo: 'Ofício do aprendiz' }], itens: [{ livre: true, limitePP: 50, rotulo: 'Item que você possa fabricar (até 50 PP)' }, { ref: 'instrumentos-de-oficio', nome: 'Instrumentos de ofício', deEscolha: 'oficio' }] },
    aristocrata: { resumo: 'Treinado em Nobreza; recebe 300 PP × nível ao subir de nível', efeitos: [{ t: 'treino', p: 'nobreza' }], itens: [{ livre: true, limitePP: 1000, rotulo: 'Herança de família (item normal ou superior até 1.000 PP)' }, { nome: 'Joias (100 PP)', espacos: 1 }, { ref: 'traje-da-corte', nome: 'Veste da corte' }] },
    artista: { resumo: 'Treinado em Atuação e Enganação', efeitos: [{ t: 'treino', p: 'atuacao' }, { t: 'treino', p: 'enganacao' }], itens: [{ ref: 'estojo-de-disfarces' }, { ref: 'instrumento-musical' }] },
    'auxiliar-de-cozinha': { resumo: 'Treinado em Ofício (cozinheiro); pratos especiais +1', efeitos: [{ t: 'treino', p: 'oficio:cozinheiro' }], itens: [{ ref: 'instrumentos-de-oficio', nome: 'Instrumentos de cozinheiro' }, { nome: 'Matéria-prima para pratos especiais (50 PP)', espacos: 1 }] },
    campones: { resumo: '+3 PM; 1 PM: +1d4 num teste de perícia', efeitos: [{ t: 'pm', v: 3 }], itens: [{ arma: 'lanca', nome: 'Ferramenta agrícola (como lança)' }, { ref: 'racao-de-viagem-por-dia', qtd: 10, nome: 'Rações de viagem' }] },
    'crianca-da-guerra': { resumo: 'Treinado em Iniciativa; um poder de combate', efeitos: [{ t: 'treino', p: 'iniciativa' }], escolhas: [{ id: 'poder', tipo: 'poder', grupo: 'combate', rotulo: 'Poder de combate (Criança da Guerra)' }], itens: [{ escolha: 'arma', filtro: { proficiencia: 'marcial' }, rotulo: 'Arma marcial com a insígnia do exército' }] },
    'discipulo-arcano': { resumo: 'Treinado em Misticismo; +1 na CD de suas magias arcanas', efeitos: [{ t: 'treino', p: 'misticismo' }, { t: 'cdArcana', v: 1 }], itens: [{ ref: 'essencia-de-mana', qtd: 2 }] },
    escravo: { resumo: 'Treinado em Fortitude; +3 PV no 1º nível e +1 PV por nível seguinte', efeitos: [{ t: 'treino', p: 'fortitude' }, { t: 'pv1', v: 3 }, { t: 'pvNivelSeguinte', v: 1 }], itens: [{ ref: 'algemas' }, { arma: 'maca', nome: 'Ferramenta pesada (como maça)' }] },
    escudeiro: { resumo: 'Treinado em Percepção; +2 na Defesa', efeitos: [{ t: 'treino', p: 'percepcao' }, { t: 'defesa', v: 2 }], itens: [{ alternativa: [[{ ref: 'cota-de-malha' }], [{ ref: 'escudo-pesado' }, { ref: 'elmo-pesado' }]], rotulo: 'Equipamento do antigo senhor' }] },
    estudioso: { resumo: 'Treinado em Conhecimento; 2 PM: troca um teste por Conhecimento (1/cena)', efeitos: [{ t: 'treino', p: 'conhecimento' }], itens: [{ ref: 'balsamo-restaurador' }, { ref: 'essencia-de-mana' }] },
    grumete: { resumo: '+2 em Acrobacia e Atletismo; equilibrando ou escalando não fica desprevenido nem lento', efeitos: [{ t: 'pericia', p: 'acrobacia', v: 2 }, { t: 'pericia', p: 'atletismo', v: 2 }], itens: [{ ref: 'corda' }, { dinheiro: '2d6' }] },
    herdeiro: { resumo: '+3 PV e um poder geral', efeitos: [{ t: 'pv1', v: 3 }], escolhas: [{ id: 'poder', tipo: 'poder', rotulo: 'Poder geral (Herdeiro)' }], itens: [{ livre: true, limitePP: 1000, rotulo: 'Herança de família (item normal ou superior até 1.000 PP)' }] },
    isolado: { resumo: '+3 PM e um poder geral', efeitos: [{ t: 'pm', v: 3 }], escolhas: [{ id: 'poder', tipo: 'poder', rotulo: 'Poder geral (Isolado)' }], itens: [{ ref: 'equipamento-de-viagem' }, { ref: 'racao-de-viagem-por-dia', qtd: 5, nome: 'Rações de viagem' }] },
    'mascote-da-guarda': { resumo: 'Treinado em Atletismo; +2 em testes de ataque', efeitos: [{ t: 'treino', p: 'atletismo' }, { t: 'ataque', v: 2 }], itens: [{ escolha: 'arma', filtro: { proficiencia: 'marcial' }, rotulo: 'Arma marcial com a insígnia da guarda' }] },
    'membro-de-gangue': { resumo: 'Treinado em Intimidação; ação padrão extra no 1º turno de cada cena de ação', efeitos: [{ t: 'treino', p: 'intimidacao' }], itens: [{ escolha: 'arma', filtro: { proficiencia: 'simples', proposito: 'corpo' }, rotulo: 'Arma simples corpo a corpo' }], nota: 'A Tabela 1-16 resume este benefício como "+1 em rolagens de dano corpo a corpo"; o app segue o texto da origem (p. 68).' },
    nomade: { resumo: '+2 em Atletismo e Sobrevivência; sem penalidade por terreno difícil natural', efeitos: [{ t: 'pericia', p: 'atletismo', v: 2 }, { t: 'pericia', p: 'sobrevivencia', v: 2 }], itens: [{ ref: 'bordao' }, { ref: 'equipamento-de-viagem' }] },
    orfao: { resumo: 'Treinado em Atletismo; +3m de deslocamento', efeitos: [{ t: 'treino', p: 'atletismo' }, { t: 'desloc', v: 3 }], itens: [{ ref: 'adaga' }] },
    predestinado: { resumo: '+1 em um atributo à escolha', escolhas: [{ id: 'atributo', tipo: 'atributos', quantidade: 1, valor: 1, rotulo: '+1 em um atributo' }], itens: [{ livre: true, limitePP: 100, rotulo: 'Um item qualquer (até 100 PP)' }, { nome: 'Tatuagem ou objeto pequeno ligado ao destino', espacos: 0 }] },
    rato: { resumo: 'Treinado em Furtividade e Ladinagem', efeitos: [{ t: 'treino', p: 'furtividade' }, { t: 'treino', p: 'ladinagem' }], itens: [{ ref: 'ferramentas-de-ladrao' }] },
    receptaculo: { resumo: 'Lança uma magia de 1º círculo à escolha (Car)', escolhas: [{ id: 'magia', tipo: 'magia', circulo: 1, tipoMagia: 'qualquer', atributos: ['car'], rotulo: 'Magia de 1º círculo (Receptáculo)' }], itens: [{ ref: 'essencia-de-mana' }, { nome: 'Marca de nascença ou tatuagem', espacos: 0 }] },
    refugiado: { resumo: 'Treinado em Vontade; condição de descanso uma categoria melhor', efeitos: [{ t: 'treino', p: 'vontade' }], itens: [{ livre: true, limitePP: 100, rotulo: 'Item da terra natal (até 100 PP)' }] },
    selvagem: { resumo: 'Treinado em Sobrevivência; +2 em rolagens de dano corpo a corpo', efeitos: [{ t: 'treino', p: 'sobrevivencia' }, { t: 'danoCorpo', v: 2 }], itens: [{ escolha: 'arma', filtro: { proficiencia: 'simples' }, rotulo: 'Uma arma simples' }] },
    servical: { resumo: 'Treinado em Diplomacia e Intuição', efeitos: [{ t: 'treino', p: 'diplomacia' }, { t: 'treino', p: 'intuicao' }], itens: [{ ref: 'traje-da-corte', nome: 'Carta de recomendação (equivale a veste da corte)' }, { dinheiro: '4d6' }] },
    trapaceiro: { resumo: 'Treinado em Enganação; pode usar Enganação no lugar de Diplomacia', efeitos: [{ t: 'treino', p: 'enganacao' }], itens: [{ ref: 'estojo-de-disfarces' }] },
  };

  // Efeitos dos poderes gerais que mudam números da ficha (os demais ficam só no texto)
  const poderes = {
    'magia-ilimitada': [{ t: 'limitePMAtr' }],
    'inventario-organizado': [{ t: 'cargaAtr', a: 'int' }, { t: 'meioEspacoQuarto' }],
    'costas-largas': [{ t: 'carga', v: 5 }, { t: 'vestidos', v: 1 }],
    // poderes de combate com bônus fixo para um tipo de arma (LB p. 85–89); os que dependem da situação ficam no texto
    'precisao-letal': [{ t: 'armaCond', alvo: 'todas', margem: 1 }],
    'estilo-de-disparo': [{ t: 'armaCond', alvo: 'disparo', danoAtr: 'des' }],
    'estilo-de-duas-maos': [{ t: 'armaCond', alvo: 'duasMaos', dano: 5 }],
    'estilo-de-arma-longa': [{ t: 'armaCond', alvo: 'alongada', ataque: 2 }],
    'estilo-de-arremesso': [{ t: 'armaCond', alvo: 'arremesso', dano: 2, ataqueSe: 'saqueRapido', ataqueSeV: 2 }],
    gladiador: [{ t: 'armaCond', alvo: 'exotica', dano: 2 }],
    'ataque-preciso': [{ t: 'armaCond', alvo: 'umaMaoCorpo', nota: 'com a outra mão vazia, margem de ameaça +2 e multiplicador +1' }],
    'estilo-de-uma-arma': [{ t: 'armaCond', alvo: 'umaMaoCorpo', nota: 'com a outra mão vazia, +2 no ataque e na Defesa' }],
    esquiva: [{ t: 'defesa', v: 2 }, { t: 'pericia', p: 'reflexos', v: 2 }],
    vitalidade: [{ t: 'pvNivel', v: 1 }, { t: 'pericia', p: 'fortitude', v: 2 }],
    atletico: [{ t: 'pericia', p: 'atletismo', v: 2 }, { t: 'desloc', v: 3 }],
    glutao: [{ t: 'pvNivel', v: 1 }],
    investigador: [{ t: 'pericia', p: 'investigacao', v: 2 }, { t: 'somaAtrPericia', p: 'intuicao', a: 'int' }],
    'sentidos-agucados': [{ t: 'pericia', p: 'percepcao', v: 2 }],
    'vontade-de-ferro': [{ t: 'pmMeioNivel', v: 1 }, { t: 'pericia', p: 'vontade', v: 2 }],
    'saque-rapido': [{ t: 'pericia', p: 'iniciativa', v: 2 }, { t: 'saqueRapido' }],
    acrobatico: [{ t: 'atrPericiaMax', p: 'atletismo', a: 'des' }],
    encouracado: [{ t: 'defesa', v: 2, soPesada: true }],
    'estilo-de-arma-e-escudo': [{ t: 'escudoBonus', v: 2 }],
    'parede-de-escudos': [{ t: 'escudoBonus', v: 1 }],
    fanatico: [{ t: 'semReducaoArmaduraPesada' }],
    inexpugnavel: [{ t: 'resist', v: 2, soPesada: true }],
    'acuidade-com-arma': [{ t: 'acuidade' }],
    // For em vez de Des no ataque com armas de arremesso (LB p. 84)
    'arremesso-potente': [{ t: 'arremessoPotente' }],
  };
  // Poderes que pedem um parâmetro
  const poderesParametro = {
    'treinamento-em-pericia': { tipo: 'pericia', rotulo: 'Perícia' },
    'foco-em-pericia': { tipo: 'pericia', rotulo: 'Perícia', semAtaque: true },
    proficiencia: { tipo: 'proficiencia', rotulo: 'Proficiência' },
    'foco-em-arma': { tipo: 'arma', rotulo: 'Arma' },
    'foco-em-magia': { tipo: 'magia', rotulo: 'Magia' },
  };

  /*
   * Poderes de classe (LB p. 27–62) que mudam números da ficha; o resto fica
   * só no texto. Mesmo id em classes diferentes = mesmo efeito.
   * Condições: semPesada (não vale com armadura pesada), soPesada (só com
   * armadura pesada), comArmadura (só vestindo armadura).
   */
  const aprendeMagias = (v, fora) => [{ t: 'magiasExtras', v }, ...(fora ? [{ t: 'magiasForaLista', v: fora }] : [])];
  const poderesClasse = {
    'cicatrizes-ritualisticas': [{ t: 'pericia', p: 'intimidacao', v: 2 }, { t: 'rd', v: 2 }],
    'critico-brutal': [{ t: 'criticoCorpo', v: 1 }],
    'furia-do-deserto': [{ t: 'desloc', v: 3 }],
    'pele-de-ferro': [{ t: 'defesa', v: 4, semPesada: true }],
    'pele-de-aco': [{ t: 'defesa', v: 4, semPesada: true }],
    'presas-afiadas': [{ t: 'armaCond', alvo: 'natural', margem: 2 }],
    'totem-espiritual': [{ t: 'pmAtr', a: 'sab' }],
    'aumentar-repertorio': aprendeMagias(2),
    'diletante-mistico': aprendeMagias(1, 1),
    'pernas-do-mar': [{ t: 'pericia', p: 'acrobacia', v: 2 }, { t: 'pericia', p: 'atletismo', v: 2 }],
    'presenca-paralisante': [{ t: 'somaAtrPericia', p: 'iniciativa', a: 'car' }],
    'flagelo-dos-mares': [{ t: 'magia', id: 'amedrontar', atr: 'car' }],
    esgrimista: [{ t: 'danoAtrLimitado', a: 'int', arma: 'leveAgil' }],
    arqueiro: [{ t: 'danoAtrLimitado', a: 'sab', arma: 'distancia' }],
    'elo-com-a-natureza': [{ t: 'pmAtr', a: 'sab' }, { t: 'magia', id: 'caminhos-da-natureza', atr: 'sab' }],
    escudeiro: [{ t: 'danoTodos', v: 1 }, { t: 'defesa', v: 1, comArmadura: true }],
    etiqueta: [{ t: 'pericia', p: 'diplomacia', v: 2 }, { t: 'pericia', p: 'nobreza', v: 2 }],
    pajem: [{ t: 'pericia', p: 'diplomacia', v: 2 }],
    'especializacao-em-armadura': [{ t: 'rd', v: 5, soPesada: true }],
    // cavaleiro (LB p. 40) e soldado (LB p. 62): com escudo, o bônus de Defesa dele soma nas resistências
    solidez: [{ t: 'solidez' }],
    // soldado (LB p. 62): dobra Especialização em Arma e Especialista em Armadura juntos
    'equipamento-padrao': [{ t: 'equipamentoPadrao' }],
    'conhecimento-magico': aprendeMagias(2),
    'aspecto-do-inverno': aprendeMagias(1, 1),
    'aspecto-do-outono': aprendeMagias(1, 1),
    'aspecto-da-primavera': aprendeMagias(1, 1),
    'aspecto-do-verao': aprendeMagias(1, 1),
    'forca-dos-penhascos': [{ t: 'pericia', p: 'fortitude', v: 2 }],
    'liberdade-da-pradaria': [{ t: 'pericia', p: 'reflexos', v: 2 }],
    'tranquilidade-dos-lagos': [{ t: 'pericia', p: 'vontade', v: 2 }],
    'segredos-da-natureza': aprendeMagias(2),
    camaleao: [{ t: 'magia', id: 'disfarce-ilusorio', atr: 'car' }],
    gatuno: [{ t: 'pericia', p: 'atletismo', v: 2 }],
    'mente-criminosa': [{ t: 'somaAtrPericia', p: 'ladinagem', a: 'int' }, { t: 'somaAtrPericia', p: 'furtividade', a: 'int' }],
    sombra: [{ t: 'pericia', p: 'furtividade', v: 2 }],
    'conhecimento-proibido': aprendeMagias(1, 1),
    'fortalecimento-arcano': [{ t: 'cdMagiaFortalecida' }],
    'poder-magico': [{ t: 'pmNivel', v: 1 }],
    'armadura-brilhante': [{ t: 'defesaAtrPesada', a: 'car' }],
    'voz-poderosa': [{ t: 'pericia', p: 'diplomacia', v: 2 }, { t: 'pericia', p: 'intimidacao', v: 2 }],
  };
  const poderesClasseParametro = {
    'aumento-de-atributo': { tipo: 'atributo', rotulo: 'Atributo' },
    'especializacao-em-arma': { tipo: 'arma', rotulo: 'Arma' },
    'mestre-em-arma': { tipo: 'arma', rotulo: 'Arma' },
    'especialista-em-armadura': { tipo: 'armadura', rotulo: 'Armadura' },
    'truque-magico': { tipo: 'magiaArcana1', rotulo: 'Magia arcana de 1º círculo' },
    'totem-espiritual': { tipo: 'totem', rotulo: 'Animal totêmico' },
    'educacao-privilegiada': { tipo: 'periciasClasse', quantidade: 2, rotulo: 'Duas perícias de nobre' },
  };

  // Dinheiro inicial acima do 1º nível (Tabela 3-1, LB p. 96)
  const dinheiroPorNivel = { 2: 300, 3: 600, 4: 1000, 5: 2000, 6: 3000, 7: 5000, 8: 7000, 9: 10000, 10: 13000, 11: 20000, 12: 28000, 13: 37000, 14: 47000, 15: 58000, 16: 70000, 17: 95000, 18: 125000, 19: 160000, 20: 200000 };

  // Propriedades das armas (LB p. 99 e descrições p. 102–106)
  const armas = {
    adaga: ['arremessavel', 'discreta', 'ligeira'], punhal: ['discreta', 'ligeira'],
    lanca: ['arremessavel'], machadinha: ['arremessavel'],
    azagaia: ['arremesso'], arpao: ['arremesso'], rede: ['arremesso'],
    'arco-longo': ['somaFor'], 'arco-de-guerra': ['somaFor', 'desbalanceada'], funda: ['somaFor'],
    cimitarra: ['agil'], florete: ['agil'], rapieira: ['agil'], 'sabre-elfico': ['agil', 'marcialDuasMaos'], chicote: ['agil'], 'corrente-de-espinhos': ['agil', 'dupla'],
    'maca-de-guerra': ['desbalanceada'], marrao: ['desbalanceada'],
    alabarda: ['alongada'], 'bico-de-corvo': ['alongada'], 'lanca-montada': ['alongada'], 'martelo-longo': ['alongada'], pique: ['alongada'],
    bordao: ['dupla'],
    // exóticas que qualquer um com armas marciais usa com as duas mãos (LB p. 103, 105 e 106)
    'espada-bastarda': ['marcialDuasMaos'], 'machado-anao': ['marcialDuasMaos'],
  };
  const arcos = ['arco-curto', 'arco-longo', 'arco-de-guerra'];

  // Equipamento inicial de todo personagem de 1º nível (LB p. 95)
  const kitInicial = ['bolsa-de-lona', 'saco-de-dormir', 'traje-de-viajante'];
  const armadurasIniciais = ['armadura-de-couro', 'couro-batido', 'gibao-de-peles'];

  // ---------- itens com efeito na ficha ----------
  /*
   * Efeitos de itens usam os mesmos tipos acima, mais:
   *   pv v                +v PV                   penArmadura v   soma v na penalidade de armadura
   *   defesaSomaAtr a     soma o atributo a na Defesa (Roupa de Bobo)
   *   danoExtraCorpo txt  dano extra nos ataques corpo a corpo
   *   periciaCirculo p    soma o círculo máximo de magia na perícia p (Alaúde Místico)
   *   robeArquimago       Defesa 5 + círculo arcano máximo e metade disso nas resistências (Robe do Arquimago)
   * Condições: classe (só com nível nessa classe), semClasse, semProf (some com a proficiência).
   * uso: 'vestido' (conta no limite de itens vestidos, LB p. 97), 'empunhado', 'outro' (nem um nem outro)
   *      ou 'sem' (sem benefício mecânico: não conta no limite).
   * eso: bônus de esotérico nas magias { cd, limite, tipo: 'arcana' | 'divina', classe }; uma magia só recebe
   *      os benefícios de um esotérico por vez (LB p. 116), então o app usa o melhor para cada classe.
   * ferramenta: perícia que a ferramenta modifica (as melhorias Aprimorado e Magistral somam nela);
   *      parcial: o uso em que vale (o bônus vira nota em vez de entrar no total).
   * notas: o que o item faz e o app não soma (efeito situacional).
   */
  const per = (p, v) => ({ t: 'pericia', p, v });
  const efeitosItens = {
    // armaduras com efeito próprio (LB p. 108)
    'armadura-acolchoada': { uso: 'armadura', efeitos: [per('fortitude', 2)] },
    'cota-de-aneis': { uso: 'armadura', efeitos: [{ t: 'deslocArmadura', v: -1.5 }] },
    // vestuário (LB p. 115–116)
    'andrajos-de-aldeao': { uso: 'vestido', pericia: 'investigacao', parcial: 'para interrogar', notas: ['+2 em Investigação para interrogar; –2 em perícias de Carisma contra quem se importa com classe social'] },
    bandana: { uso: 'vestido', pericia: 'intimidacao', efeitos: [per('intimidacao', 1)] },
    'botas-de-camurca': { uso: 'vestido', pericia: 'acrobacia', efeitos: [per('acrobacia', 1)] },
    'botas-reforcadas': { uso: 'vestido', notas: ['+1,5m de deslocamento quando terreno difícil o reduz'] },
    'camisa-bufante': { uso: 'vestido', pericia: 'atuacao', efeitos: [per('atuacao', 1)] },
    'capa-esvoacante': { uso: 'vestido', pericia: 'enganacao', efeitos: [per('enganacao', 1)] },
    'capa-pesada': { uso: 'vestido', pericia: 'fortitude', efeitos: [per('fortitude', 1)] },
    'casaco-longo': { uso: 'vestido', pericia: 'fortitude', parcial: 'contra frio', efeitos: [{ t: 'penArmadura', v: -2 }], notas: ['+5 em Fortitude contra frio'] },
    'chapeu-de-mago': { uso: 'vestido', efeitos: [{ t: 'pm', v: 1, classe: 'mago' }], notas: ['o +1 PM só vale com pelo menos 1 nível de mago'] },
    'colar-de-cristal': { uso: 'vestido', efeitos: [{ t: 'pm', v: 1 }], notas: ['funciona depois de um dia de uso'] },
    'elmo-leve': { uso: 'vestido', notas: ['fortificação leve (25%)'] },
    'elmo-pesado': { uso: 'vestido', notas: ['fortificação média (50%)'] },
    'enfeite-de-elmo': { uso: 'vestido', notas: ['resistência a medo +2'] },
    'farrapos-de-ermitao': { uso: 'vestido', pericia: 'adestramento', efeitos: [per('diplomacia', -2), per('adestramento', 2)], notas: ['–2 em Investigação para interrogar'] },
    'gorro-de-ervas': { uso: 'vestido', pericia: 'vontade', efeitos: [per('vontade', 1)] },
    'luva-de-pelica': { uso: 'vestido', pericia: 'ladinagem', efeitos: [per('ladinagem', 1)] },
    manopla: { uso: 'vestido', notas: ['ataques desarmados causam dano letal'] },
    'manto-camuflado': { uso: 'vestido', pericia: 'furtividade', parcial: 'no terreno do manto', notas: ['+2 em Furtividade no terreno do manto'] },
    'manto-eclesiastico': { uso: 'vestido', pericia: 'religiao', efeitos: [per('religiao', 1)] },
    'robe-de-mago': { uso: 'vestido', pericia: 'misticismo', efeitos: [per('misticismo', 1)] },
    rondel: { uso: 'vestido', efeitos: [{ t: 'defesa', v: 1 }, { t: 'ataque', v: -2, semProf: 'pesada' }] },
    'sapatos-de-camurca': { uso: 'vestido', pericia: 'acrobacia', efeitos: [per('acrobacia', 1)] },
    tabardo: { uso: 'vestido', pericia: 'diplomacia', efeitos: [per('diplomacia', 1)] },
    'traje-da-corte': { uso: 'vestido', notas: ['sem ele, –5 em perícias de Carisma em bailes e palácios'] },
    'traje-de-viajante': { uso: 'sem' },
    'veste-de-seda': { uso: 'vestido', pericia: 'reflexos', efeitos: [per('reflexos', 1)] },
    // equipamento de aventura (LB p. 110–111)
    mochila: { uso: 'vestido', efeitos: [{ t: 'carga', v: 2 }] },
    'bandoleira-de-pocoes': { uso: 'vestido', notas: ['saca itens alquímicos e poções como ação livre'] },
    'organizador-de-pergaminhos': { uso: 'vestido', notas: ['saca pergaminhos como ação livre'] },
    // ferramentas (LB p. 114–115)
    'maleta-de-medicamentos': { uso: 'empunhado', ferramenta: 'cura' },
    // o Ofício vem do item (instrumentos de cozinheiro, de armeiro…): é o parâmetro, e Aprimorado soma nele
    'instrumentos-de-oficio': { uso: 'empunhado', ferramenta: 'param', parametro: { rotulo: 'Ofício', opcoes: ['alquimista', 'armeiro', 'artesão', 'alfaiate', 'cozinheiro', 'escriba', 'marinheiro', 'ourives', 'pedreiro', 'fazendeiro', 'pescador', 'estalajadeiro', 'pintor'].map((o) => 'oficio:' + o) } },
    'colecao-de-livros': { uso: 'outro', ferramenta: 'param', parametro: { rotulo: 'Assunto', opcoes: ['conhecimento', 'guerra', 'misticismo', 'nobreza', 'religiao'] }, efeitos: [per('param', 1)] },
    'ferramentas-de-ladrao': { uso: 'empunhado', ferramenta: 'ladinagem', parcial: 'para abrir fechaduras e sabotar' },
    'estojo-de-disfarces': { uso: 'outro', ferramenta: 'enganacao', parcial: 'para disfarce' },
    'equipamento-de-viagem': { uso: 'outro', ferramenta: 'sobrevivencia', parcial: 'para acampar' },
    'balanca-de-mercador': { uso: 'outro', ferramenta: 'diplomacia', parcial: 'para barganhar', notas: ['+2 em Diplomacia para barganhar'] },
    luneta: { uso: 'empunhado', ferramenta: 'percepcao', parcial: 'para observar em alcance longo', notas: ['+5 em Percepção para observar em alcance longo ou além'] },
    'instrumento-musical': { uso: 'empunhado', ferramenta: 'atuacao', parcial: 'com o instrumento', instrumento: true },
    'alaude-elfico': { uso: 'empunhado', ferramenta: 'atuacao', parcial: 'com o instrumento', instrumento: true },
    'lira-graciosa': { uso: 'empunhado', ferramenta: 'atuacao', parcial: 'com o instrumento', instrumento: true, notas: ['+2 em Atuação na Balada Fascinante e no Manipular'] },
    'pandeiro-das-planicies': { uso: 'empunhado', ferramenta: 'atuacao', parcial: 'com o instrumento', instrumento: true },
    'tambor-das-profundezas': { uso: 'empunhado', ferramenta: 'atuacao', parcial: 'com o instrumento', instrumento: true },
    'flauta-mistica': { uso: 'empunhado', ferramenta: 'atuacao', parcial: 'com o instrumento', instrumento: true, eso: [{ cd: 1, classe: 'bardo' }] },
    // esotéricos (LB p. 116–117): só os bônus numéricos; o resto fica no texto do item
    'varinha-arcana': { uso: 'empunhado', eso: [{ cd: 1, tipo: 'arcana' }] },
    'cajado-arcano': { uso: 'empunhado', eso: [{ cd: 1, limite: 1, tipo: 'arcana' }], notas: ['empunhado com as duas mãos; serve como bordão'] },
    'orbe-cristalina': { uso: 'empunhado', eso: [{ limite: 1, tipo: 'arcana' }] },
    'carrilhao-consagrado': { uso: 'empunhado', eso: [{ cd: 1, tipo: 'divina' }] },
    'tomo-hermetico': { uso: 'empunhado', notas: ['+2 na CD das magias arcanas de uma escola'] },
  };

  // Itens mágicos (LB p. 278–287). base: o item mundano que ele é; arma/armadura: o que soma nele;
  // melhorias: as que o próprio texto dá (ex.: Corta Almas é uma espada longa pungente atroz).
  const A = (base, ataque, dano, mais) => ({ base, arma: { ataque, dano, ...(mais || {}) } });
  const atr = (a, v) => ({ efeitos: [{ t: 'atr', a, v }], notas: ['funciona depois de um dia de uso'] });
  const itensMagicos = {
    'adaga-da-cooperacao': { base: 'adaga', notas: ['flanqueando: bônus de flanquear +4 e +4 no dano'] },
    'alaude-mistico': { uso: 'empunhado', efeitos: [{ t: 'periciaCirculo', p: 'atuacao' }], notas: ['soma o círculo máximo também na CD das habilidades de bardo'] },
    'aljava-venenosa': {},
    'amuleto-da-robustez': atr('con', 2),
    'amuleto-da-segunda-chance': { efeitos: [{ t: 'resist', v: 2 }], notas: ['ressuscita com 1 PV uma vez'] },
    'anel-da-protecao': { efeitos: [{ t: 'defesa', v: 2 }] },
    'anel-de-invisibilidade': {},
    'anel-de-muitos': {},
    'anel-do-sustento': { efeitos: [{ t: 'pv', v: 10 }], notas: ['funciona depois de uma semana de uso'] },
    'arco-vingativo': { base: 'arco-longo', notas: ['contra o alvo nomeado: +5 no ataque e no dano, dano dois passos maior; –5 contra outros'] },
    'armadura-do-heroi': { base: 'armadura-completa', armadura: { defesa: 4 } },
    'armadura-do-matador-de-magos': { base: 'meia-armadura', melhorias: ['reforcada'], notas: ['resistência a magia +5'] },
    'armadura-de-insultos': { base: 'meia-armadura', melhorias: ['cravejado-de-gemas'], armadura: { defesa: 2 } },
    'armadura-do-bandoleiro': { base: 'couro-batido', melhorias: ['reforcada'], armadura: { defesa: 2 }, notas: ['investida sem penalidade na Defesa e com um dado de dano extra'] },
    'azagaia-dos-relampagos': { base: 'azagaia' },
    'baralho-marcado': { uso: 'outro', efeitos: [per('enganacao', 5)] },
    'barco-de-brinquedo': { uso: 'outro' },
    'berrante-da-coragem': { uso: 'empunhado' },
    'besta-explosiva': { base: 'besta-pesada' },
    'besta-perseguidora': A('besta-leve', 4, 4),
    'bola-de-cristal': { uso: 'outro' },
    'botas-velozes': { efeitos: [{ t: 'desloc', v: 3 }] },
    'braceletes-da-vibora': { efeitos: [per('iniciativa', 2)], notas: ['+4 no dano contra alvos desprevenidos'] },
    'brincos-da-sagacidade': atr('int', 1),
    'cabana-viva': { uso: 'outro' },
    'caldeirao-da-fartura': { uso: 'outro', espacos: 5 },
    'caneca-da-partilha': { uso: 'outro' },
    'carapaca-demoniaca': { base: 'armadura-completa', melhorias: ['macabro'], armadura: { defesa: 4 }, efeitos: [{ t: 'danoExtraCorpo', texto: '1d8 de trevas' }] },
    'cetro-ardente': { base: 'cetro-elemental', melhorias: ['energetico'], uso: 'empunhado', notas: ['quem falha na resistência contra sua magia de fogo fica em chamas (2d6 por rodada)'] },
    'chave-mestra': { ...A('adaga', 2, 2, { margem: 2 }), efeitos: [per('ladinagem', 5)], notas: ['serve como ferramentas de ladrão'] },
    'chicote-do-feitor': A('chicote', 2, 2, { danoBase: '2d8', tipo: 'Trevas' }),
    'cimitarra-defensora': { ...A('cimitarra', 2, 2), efeitos: [{ t: 'defesa', v: 2 }] },
    'cimitarra-silvestre': A('cimitarra', 2, 2, { notas: ['+1d6 ao ar livre; +2d6 sob a copa de árvores'] }),
    'cinto-do-gigante': atr('for', 2),
    'colar-guardiao': { efeitos: [{ t: 'defesa', v: 5 }] },
    'colhedora-de-pecados': A('gadanho', 4, 4, { notas: ['+6 contra alvos com condição mental ou de medo'] }),
    'corda-da-escalada': { uso: 'outro' },
    'coroa-majestosa': atr('car', 2),
    'corta-almas': { base: 'espada-longa', melhorias: ['certeira', 'pungente', 'cruel', 'atroz'], arma: { ataque: 4, dano: 4 } },
    'cota-de-malha-elfica': { base: 'cota-de-malha', armadura: { defesa: 2, penalidade: 0, peso: 'leve' } },
    'cota-vigilante': { base: 'cota-de-talas', armadura: { defesa: 2 }, efeitos: [per('iniciativa', 2), per('percepcao', 2)] },
    'couro-de-tubarao': { base: 'armadura-de-couro', melhorias: ['espinhosa-armadura'], armadura: { defesa: 2 }, efeitos: [{ t: 'danoCorpo', v: 2 }], notas: ['+5 em Atletismo para nadar'] },
    'escudo-do-eclipse': { base: 'escudo-pesado', armadura: { defesa: 4 }, efeitos: [{ t: 'danoExtraCorpo', texto: '1d8 de trevas' }], notas: ['redução de trevas 10; Escuridão por 1 PM'] },
    'escudo-dos-reflexos': { base: 'escudo-leve', armadura: { defesa: 4 }, efeitos: [{ t: 'resist', v: 4 }] },
    'escudo-esmagador': { base: 'escudo-pesado', melhorias: ['reforcada'], notas: ['ataques com o escudo: +2 no ataque e no dano, dano dois passos maior'] },
    'escudo-invisivel': { base: 'escudo-pesado', armadura: { penalidade: 0 }, espacos: 1, notas: ['anel: deixa a mão livre'] },
    'espada-do-arrojado': { ...A('espada-larga', 4, 4), efeitos: [per('iniciativa', 4)] },
    'espada-vampirica': A('montante', 2, 2),
    'estandarte-vitorioso': { uso: 'empunhado' },
    'estatueta-animista': { uso: 'outro' },
    'estola-da-serenidade': atr('sab', 2),
    'estrela-polar': A('maca-estrela', 2, 2, { extra: '1d8 de frio' }),
    'ferraduras-da-velocidade': { uso: 'outro' },
    'flauta-fantasma': { tipo: 'acessorio', uso: 'empunhado', efeitos: [per('atuacao', 2)] },
    'florete-trapaceiro': { base: 'florete', melhorias: ['certeira', 'pungente'], notas: ['+5 em Enganação para fintar; +1d6 contra desprevenidos'] },
    'folha-seca': { armaduraPropria: { categoria: 'armadura', peso: 'leve', defesa: 6, penalidade: 0, espacos: 2 } },
    'garrafa-da-fumaca-eterna': { uso: 'outro' },
    'gema-da-luminosidade': { uso: 'empunhado' },
    'gemeas-de-aco': { ...A('espada-curta', 4, 4, { notas: ['as duas acertam o mesmo alvo: +2d10'] }), efeitos: [{ t: 'defesa', v: 4 }], espacos: 2 },
    'lamina-disciplinada': A('espada-larga', 2, 2),
    'lamina-sagrada': A('espada-longa', 4, 4, { notas: ['+2d8 contra demônios e mortos-vivos'] }),
    'lanca-celeste': A('lanca-montada', 2, 2),
    'lanterna-da-revelacao': { uso: 'empunhado' },
    'luneta-da-inversao': { uso: 'empunhado' },
    'luvas-da-delicadeza': atr('des', 1),
    'luvas-da-libertacao': {},
    'luvas-do-definhamento': { notas: ['+5 na CD das magias de necromancia'] },
    'machado-manticora': A('machado-de-batalha', 2, 2),
    'manoplas-do-ogro': atr('for', 1),
    'manto-da-aranha': { notas: ['resistência a veneno +5; imune a teias'] },
    'manto-da-resistencia': { efeitos: [{ t: 'resist', v: 2 }] },
    'manto-das-estrelas': { efeitos: [{ t: 'resist', v: 2 }] },
    'manto-do-fascinio': atr('car', 1),
    'manto-do-morcego': { efeitos: [per('furtividade', 5)] },
    'manto-elfico': { efeitos: [per('furtividade', 5)], notas: ['o +5 em Furtividade pede o capuz cobrindo o rosto'] },
    'marreta-da-tempestade': A('marreta-de-guerra', 4, 4, { extra: '1d8 de eletricidade' }),
    'martelo-fiel': { ...A('martelo-de-batalha', 4, 4, { notas: ['arremessável em alcance curto; volta voando (pegar = reação)'] }), melhorias: ['macica'] },
    'mascara-abissal': { efeitos: [per('intimidacao', 5)], notas: ['arma natural de chifres (1d6, x2, perfuração); conta como demônio'] },
    'mochila-de-carga': { efeitos: [{ t: 'carga', v: 10 }], espacos: 0 },
    'montanha-irma': { base: 'armadura-completa', armadura: { defesa: 4 }, notas: ['RD 10 pisando em pedra ou rocha'] },
    'muralha-portatil': { base: 'escudo-torre', armadura: { defesa: 2 } },
    nevasca: A('machado-de-guerra', 4, 4, { extra: '2d6 de frio' }),
    'penas-de-aguia': { base: 'couro-batido', armadura: { defesa: 4 } },
    'pele-de-lobo': { base: 'gibao-de-peles', melhorias: ['ajustada'], armadura: { defesa: 2 } },
    'pingente-da-saude': { notas: ['imunidade a doenças e venenos (depois de um dia de uso)'] },
    'pingente-da-sensatez': atr('sab', 1),
    'pintura-de-guerra-elfica': { uso: 'outro' },
    'placa-reluzente': { base: 'armadura-completa', melhorias: ['ajustada', 'polida'], armadura: { defesa: 4 } },
    'pulseira-da-celeridade': atr('des', 2),
    raio: A('espada-curta', 2, 2, { notas: ['com Trovão na outra mão: +4 e +2d6 de eletricidade'] }),
    'rapieira-do-desespero': { base: 'rapieira', notas: ['ferido: +2 no ataque e no dano; com metade dos PV: margem e multiplicador +2'] },
    'robe-do-arquimago': { efeitos: [{ t: 'robeArquimago' }] },
    'roupa-de-bobo': { base: 'armadura-de-couro', efeitos: [{ t: 'defesaSomaAtr', a: 'car' }, per('acrobacia', 5)] },
    'sabre-silvestre': { ...A('sabre-elfico', 2, 2), efeitos: [{ t: 'defesa', v: 2 }], notas: ['Ataque Extra só com esta arma'] },
    'segunda-pele': { base: 'couro-batido', armadura: { defesa: 4 }, notas: ['+2 na CD dos seus efeitos de medo'] },
    'sela-encantada': { uso: 'outro', notas: ['montado: +2 nos testes de resistência e +5 em Cavalgar'] },
    siroco: A('cimitarra', 2, 2, { extra: '2d6 de fogo' }),
    'sorte-ensacada': { uso: 'outro' },
    'tabardo-abencoado': { efeitos: [{ t: 'defesa', v: 2 }], notas: ['PM temporários iguais ao Carisma no início de cada combate'] },
    'tapete-voador': { uso: 'outro' },
    'tiara-da-destruicao': {},
    'tiara-da-sapiencia': atr('int', 2),
    'tiara-da-telepatia': {},
    'tomo-dos-antigos': { uso: 'outro' },
    'torque-do-vigor': { tipo: 'acessorio', poder: 'P', ...atr('con', 1) },
    'traje-do-sono-tranquilo': { base: 'armadura-acolchoada', armadura: { defesa: 8 } },
    'tridente-acido': A('tridente', 2, 2, { extra: '2d4 de ácido' }),
    trovao: A('espada-curta', 2, 2, { notas: ['com Raio na outra mão: +4 e +2d6 de impacto'] }),
    'tunica-do-diplomata': { efeitos: [per('diplomacia', 5)] },
    'varinha-eterna': { base: 'varinha-arcana', melhorias: ['poderoso'], uso: 'empunhado', efeitos: [{ t: 'pm', v: 20 }], notas: ['funciona depois de um dia de uso'] },
    'vassoura-voadora': { uso: 'outro' },
    'virtude-inquebravel': { efeitos: [{ t: 'rd', v: 5, semClasse: 'cavaleiro' }, { t: 'rd', v: 10, classe: 'cavaleiro' }] },
  };
  // Itens mágicos: valor por categoria (LB p. 277)
  const faixaMagico = { P: { nome: 'menor', de: 3000, ate: 10000 }, M: { nome: 'médio', de: 10000, ate: 30000 }, G: { nome: 'maior', de: 30000, ate: null } };

  // Melhorias (Tabela 3-8, LB p. 122–124). cat: em que itens entram; req: exige outra; excl: não combina;
  // reqQualquer: exige outra melhoria qualquer; soPesada: só armadura pesada; soDisparo: só arma de disparo (não funda);
  // soPericia: só item que modifica uma perícia. arma/armadura/eso/efeitos: o que somam.
  const TODAS = ['arma', 'armadura', 'escudo', 'esoterico', 'ferramenta', 'vestuario'];
  const melhorias = {
    certeira: { cat: ['arma'], resumo: '+1 nos testes de ataque', arma: { ataque: 1 } },
    pungente: { cat: ['arma'], req: 'certeira', resumo: '+2 nos testes de ataque (no lugar do +1)', arma: { ataque: 1 } },
    cruel: { cat: ['arma'], resumo: '+1 nas rolagens de dano', arma: { dano: 1 } },
    atroz: { cat: ['arma'], req: 'cruel', resumo: '+2 nas rolagens de dano (no lugar do +1)', arma: { dano: 1 } },
    equilibrada: { cat: ['arma'], resumo: '+2 em testes de manobra', nota: '+2 em manobras' },
    'harmonizada-arma': { cat: ['arma'], reqQualquer: true, resumo: '–1 PM numa habilidade de ataque', nota: '–1 PM numa habilidade de ataque' },
    'injecao-alquimica': { cat: ['arma'], resumo: 'libera um preparado ao acertar (2 doses)', nota: 'injeção alquímica (2 doses)' },
    macica: { cat: ['arma'], excl: 'precisa', resumo: '+1 no multiplicador de crítico', arma: { mult: 1 } },
    'mira-telescopica': { cat: ['arma'], soDisparo: true, resumo: 'alcance uma categoria maior', arma: { alcance: 1 } },
    precisa: { cat: ['arma'], excl: 'macica', resumo: '+1 na margem de ameaça', arma: { margem: 1 } },
    ajustada: { cat: ['armadura', 'escudo'], resumo: '–1 na penalidade de armadura', armadura: { pen: 1 } },
    'sob-medida': { cat: ['armadura', 'escudo'], req: 'ajustada', resumo: '–2 na penalidade (no lugar do –1)', armadura: { pen: 1 } },
    delicada: { cat: ['armadura'], soPesada: true, excl: 'reforcada', resumo: 'soma 1 de Des na Defesa', armadura: { delicada: true } },
    'espinhosa-armadura': { cat: ['armadura'], resumo: 'causa dano igual à Força ao agarrar', nota: 'espinhos: dano igual à Força ao agarrar' },
    'espinhoso-escudo': { cat: ['escudo'], resumo: 'dano do escudo um passo maior', nota: 'dano do escudo um passo maior' },
    polida: { cat: ['armadura', 'escudo'], resumo: '+5 na Defesa na 1ª rodada, com luz', nota: '+5 na Defesa na 1ª rodada, em ambiente iluminado' },
    reforcada: { cat: ['armadura', 'escudo'], excl: 'delicada', resumo: '+1 na Defesa e na penalidade', armadura: { defesa: 1, pen: -1 } },
    runica: { cat: ['armadura', 'escudo'], reqQualquer: true, resumo: 'resistência a magia +2', nota: 'resistência a magia +2' },
    selada: { cat: ['armadura'], soPesada: true, resumo: '+1 nos testes de resistência', efeitos: [{ t: 'resist', v: 1 }] },
    ampliador: { cat: ['esoterico'], resumo: '+1 PM: área +3m', nota: 'Ampliador: +1 PM para área +3m' },
    armazenador: { cat: ['esoterico'], resumo: 'guarda até 5 PM', nota: 'Armazenador: guarda até 5 PM' },
    canalizador: { cat: ['esoterico'], resumo: '+1 no limite de PM das magias', eso: { limite: 1 } },
    energetico: { cat: ['esoterico'], resumo: '+1d6 no dano das magias', nota: 'magias de dano: +1d6' },
    extensor: { cat: ['esoterico'], resumo: '+2 PM: alcance maior', nota: 'Extensor: +2 PM para alcance uma categoria maior' },
    'harmonizado-esoterico': { cat: ['esoterico'], resumo: '–1 PM numa magia escolhida', nota: '–1 PM numa magia escolhida' },
    poderoso: { cat: ['esoterico'], resumo: '+1 na CD das magias', eso: { cd: 1 } },
    sentinela: { cat: ['esoterico'], resumo: '+5 na Defesa e –2 PM', efeitos: [{ t: 'defesa', v: 5 }, { t: 'pm', v: -2 }] },
    aprimorado: { cat: ['ferramenta', 'vestuario'], soPericia: true, resumo: '+1 na perícia do item', pericia: 1 },
    magistral: { cat: ['ferramenta', 'vestuario'], req: 'aprimorado', resumo: '+2 na perícia do item (no lugar do +1)', pericia: 1 },
    'banhado-a-ouro': { cat: TODAS, resumo: '+2 em Diplomacia', efeitos: [per('diplomacia', 2)] },
    'cravejado-de-gemas': { cat: TODAS, resumo: '+2 em Enganação', efeitos: [per('enganacao', 2)] },
    discreto: { cat: TODAS, resumo: '–1 espaço (mínimo 1); +5 para ocultar', espacos: -1, nota: '+5 em Ladinagem para ocultá-lo' },
    macabro: { cat: TODAS, resumo: '+2 em Intimidação, –2 em Diplomacia', efeitos: [per('intimidacao', 2), per('diplomacia', -2)] },
    // melhorias de mortífice (LB p. 124–125): o efeito depende da criatura usada
    ceifadora: { cat: ['arma'], mortifice: true, criaturas: {
      animal: { resumo: '+1 na margem de ameaça e no multiplicador', arma: { margem: 1, mult: 1 } },
      humanoide: { resumo: 'deixa o alvo sangrando (cumulativo)', nota: 'deixa o alvo sangrando (cumulativo)' },
      monstro: { resumo: '+1d8 de dano', arma: { extra: '1d8' } },
      'morto-vivo': { resumo: 'crítico drena 1d10 PV', nota: 'crítico: drena 1d10 PV como PV temporários' },
    } },
    mortalha: { cat: ['armadura'], mortifice: true, criaturas: {
      animal: { resumo: 'redução de eletricidade, frio e perfuração 10', nota: 'redução de eletricidade, frio e perfuração 10' },
      humanoide: { resumo: 'RD 5', efeitos: [{ t: 'rd', v: 5 }] },
      monstro: { resumo: 'redução de ácido, corte e fogo 10', nota: 'redução de ácido, corte e fogo 10' },
      'morto-vivo': { resumo: 'resistência a magia +5', nota: 'resistência a magia +5' },
    } },
    necromagico: { cat: ['esoterico'], mortifice: true, criaturas: {
      animal: { resumo: '+1 de dano por dado nas magias', nota: 'magias: +1 de dano por dado' },
      humanoide: { resumo: '–1 PM no custo das magias', nota: 'magias custam –1 PM' },
      monstro: { resumo: '+2 PM: +2 na CD', nota: 'magias: +2 PM para +2 na CD' },
      'morto-vivo': { resumo: '+2 PM: ignora RD e resistências', nota: 'magias: +2 PM para ignorar RD, resistências e imunidades' },
    } },
  };
  // Preço (Tabela 3-7, LB p. 122; mortífice e Arcanium, p. 124–125)
  const precoMelhorias = [0, 300, 3000, 9000, 18000];
  const precoMortifice = 9000;
  const precoArcanium = (circulo) => (circulo <= 2 ? 30000 : circulo <= 4 ? 60000 : 90000);

  // Animais totêmicos (quadro da LB p. 28): a magia de cada um, atributo-chave Sabedoria.
  // A tartaruga dá "Armadura Arcana", nome que não existe em Ghanor; a magia equivalente é Armadura Mágica.
  const totens = {
    coruja: { nome: 'Coruja', magia: 'orientacao' },
    corvo: { nome: 'Corvo', magia: 'visao-mistica' },
    falcao: { nome: 'Falcão', magia: 'detectar-ameacas' },
    grifo: { nome: 'Grifo', magia: 'primor-atletico' },
    lobo: { nome: 'Lobo', magia: 'concentracao-de-combate' },
    raposa: { nome: 'Raposa', magia: 'imagem-espelhada' },
    tartaruga: { nome: 'Tartaruga', magia: 'armadura-magica', nota: 'o livro diz Armadura Arcana, que não existe em Ghanor' },
    urso: { nome: 'Urso', magia: 'vitalidade-fantasma', nota: 'usa os aprimoramentos como um druida do seu nível' },
  };

  /*
   * Formas de ataque: efeitos ativados ou situacionais que mudam um ataque com arma. Cada forma que o
   * personagem tem vira uma linha "variação" de cada arma a que se aplica, com a conta pronta; no passo
   * Ataques dá para combinar várias num ataque montado.
   *   de:      { poder } (geral ou de classe) | { habilidade, classe } | { magia } | { situacao: true } (só no montador)
   *   vale:    (a, c) => a forma se aplica a esta arma? (padrão: todas)
   *   efeito:  (a, c) => { ataque, dano, dados: ['2d6'], dadoArma (dados extras do mesmo tipo), passos (passos de dano),
   *                        margem, atrAtaque / atrDano (atributo que substitui o da arma, se for maior), pm,
   *                        investida (já inclui o +2 da investida), magia (bônus de magia: não somam entre si, LB p. 183),
   *                        cumulativa (magia que diz acumular com outras), notas: [] }
   *   quando:  texto ou (a, c) => texto: condição, momento e duração
   *   grupo:   formas do mesmo grupo não se combinam (versões da mesma habilidade)
   *   a: { corpo, distancia, arremesso, tipo, leveOuAgil }; c: { n (nível na classe, ou de personagem), nivel, tem(id), magia, circulo, limitePM, pesada }
   */
  const corpo = (a) => a.corpo;
  const formasAtaque = [
    // poderes gerais (LB p. 84–89)
    { id: 'ataque-poderoso', nome: 'Ataque Poderoso', de: { poder: 'ataque-poderoso' }, pagina: 85, vale: (a, c) => a.corpo || (a.arremesso && c.tem('arremesso-potente')),
      efeito: () => ({ ataque: -2, dano: 5 }), quando: 'em qualquer ataque corpo a corpo, à sua escolha' },
    { id: 'corte-lacerante', nome: 'Corte Lacerante', de: { poder: 'corte-lacerante' }, pagina: 85, vale: (a) => a.corpo && /corte/i.test(a.tipo),
      efeito: () => ({ dados: ['1d10'], pm: 2 }), quando: 'decida ao atacar; se acertar, o alvo também fica sangrando' },
    { id: 'inclemente', nome: 'Inclemente', de: { poder: 'inclemente' }, pagina: 88, efeito: () => ({ dano: 5 }), quando: 'contra oponente caído, desprevenido ou indefeso' },
    { id: 'matador-de-gigantes', nome: 'Matador de Gigantes', de: { poder: 'matador-de-gigantes' }, pagina: 89, efeito: () => ({ dados: ['1d10'] }), quando: 'contra criatura Grande ou maior' },
    { id: 'carga-de-cavalaria', nome: 'Carga de Cavalaria', de: { poder: 'carga-de-cavalaria' }, pagina: 85, vale: corpo,
      efeito: () => ({ ataque: 2, dados: ['2d8'], investida: true }), quando: 'investida montada (o +2 da investida já está somado; –2 na Defesa); pode continuar se movendo' },
    { id: 'mira-apurada', nome: 'Mira Apurada', de: { poder: 'mira-apurada' }, pagina: 89, vale: (a) => a.distancia,
      efeito: () => ({ ataque: 2, margem: 2 }), quando: 'depois da ação mirar (LB p. 191), até o fim do turno' },
    // habilidades de classe
    { id: 'furia', nome: 'Fúria', de: { habilidade: 'furia', classe: 'barbaro' }, pagina: 27, vale: (a, c) => a.corpo || (a.arremesso && c.tem('furia-do-deserto')),
      efeito: (a, c) => { const x = Math.floor((c.n - 1) / 5); const b = (2 + x) * (c.tem('furia-titanica') ? 2 : 1); return { ataque: b, dano: b, pm: 2 + x, notas: x ? [`com 2 PM: ${sinalM(c.tem('furia-titanica') ? 4 : 2)}`] : [] }; },
      quando: 'até o fim da cena; sem ações que exijam calma (Furtividade, magias)' },
    { id: 'ataque-furtivo', nome: 'Ataque Furtivo', de: { habilidade: 'ataque-furtivo', classe: 'ladino' }, pagina: 50, grupo: 'ataque-furtivo',
      efeito: (a, c) => ({ dados: [`${Math.ceil(c.n / 2)}d6`] }),
      quando: (a) => `1/rodada, contra criatura desprevenida${a.distancia ? ' em alcance curto' : ''}; imunes a crítico são imunes` },
    { id: 'ataque-furtivo-flanco', nome: 'Ataque Furtivo flanqueando', de: { habilidade: 'ataque-furtivo', classe: 'ladino' }, pagina: 50, grupo: 'ataque-furtivo', vale: (a, c) => a.corpo && !c.tem('codigo-de-honra'),
      efeito: (a, c) => ({ ataque: 2, dados: [`${Math.ceil(c.n / 2)}d6`], flanco: true }),
      quando: '1/rodada, contra criatura que você esteja flanqueando (o +2 do flanco já está somado, LB p. 195)' },
    { id: 'duelo', nome: 'Duelo', de: { habilidade: 'duelo', classe: 'cavaleiro' }, pagina: 39,
      efeito: (a, c) => { const x = Math.floor((c.n - 2) / 5); return { ataque: 2 + x, dano: 2 + x, pm: 2 + x, notas: x ? ['com 2 PM: +2'] : [] }; },
      quando: 'contra o oponente escolhido em alcance curto, até o fim da cena; acaba se atacar outro' },
    { id: 'marca-da-presa', nome: 'Marca da Presa', de: { habilidade: 'marca-da-presa', classe: 'cacador' }, pagina: 36,
      efeito: (a, c) => {
        const k = Math.min(4, Math.floor((c.n - 1) / 4));
        const pf = c.tem('ponto-fraco');
        const notas = [...(k ? ['com 1 PM: +1d4'] : []), ...(pf ? ['Ponto Fraco: margem de ameaça +2'] : []), ...(c.tem('inimigo-de-criatura') ? [`contra o inimigo escolhido (Inimigo de…): dados de dano em dobro${pf ? ', margem +4' : ''}`] : [])];
        return { dados: [['1d4', '1d8', '1d12', '2d8', '2d10'][k]], pm: 1 + k, margem: pf ? 2 : 0, notas };
      },
      quando: 'ação de movimento; contra a criatura analisada, até o fim da cena' },
    { id: 'ataque-disciplinado', nome: 'Ataque Disciplinado', de: { habilidade: 'ataque-disciplinado', classe: 'soldado' }, pagina: 61,
      efeito: (a, c) => { const k = Math.min(5, 1 + Math.floor((c.n - 1) / 4)); const d = c.tem('disciplina-superior') ? 'd8' : 'd6'; return { dados: [`${k}${d}`], pm: k, notas: ['rola dois d20 e usa o melhor', ...(k > 1 ? [`com 1 PM: +1${d}`] : []), ...(d === 'd8' ? ['Disciplina Superior: dados d8'] : [])] }; },
      quando: 'decida ao atacar; o dano extra só vale se acertar' },
    { id: 'inspiracao', nome: 'Inspiração', de: { habilidade: 'inspiracao', classe: 'bardo' }, pagina: 29,
      efeito: (a, c) => { const k = Math.floor((c.n - 1) / 4); const b = 1 + k; return { ataque: b, dano: c.tem('inspiracao-marcial') ? b : 0, pm: 2 + 2 * k, notas: ['o ataque é teste de perícia (Luta ou Pontaria)', ...(k ? ['com 2 PM: +1'] : [])] }; },
      quando: (a, c) => `ação padrão; você e aliados em alcance curto, até o fim da cena${c.tem('inspiracao-marcial') ? ' (Inspiração Marcial: também no dano)' : ''}` },
    // poderes de classe
    { id: 'golpe-poderoso', nome: 'Golpe Poderoso', de: { poder: 'golpe-poderoso' }, pagina: 28, vale: corpo, efeito: () => ({ dadoArma: 1, pm: 1 }), quando: 'depois de acertar um ataque corpo a corpo' },
    { id: 'investida-imprudente', nome: 'Investida Imprudente', de: { poder: 'investida-imprudente' }, pagina: 28, vale: corpo,
      efeito: () => ({ ataque: 2, dados: ['1d12'], investida: true }), quando: 'na investida, com –5 na Defesa em vez de –2 (o +2 da investida já está somado)' },
    { id: 'investida-destruidora', nome: 'Investida Destruidora', de: { poder: 'investida-destruidora' }, pagina: 40, vale: corpo,
      efeito: () => ({ ataque: 2, dados: ['2d8'], pm: 2, investida: true }), quando: 'na investida, antes de rolar (o +2 da investida já está somado; –2 na Defesa)' },
    { id: 'valentao', nome: 'Valentão', de: { poder: 'valentao' }, pagina: 62, efeito: () => ({ ataque: 2, dano: 2 }), quando: 'contra oponente caído, desprevenido, flanqueado ou indefeso' },
    { id: 'montaria-corajosa', nome: 'Montaria Corajosa', de: { poder: 'montaria-corajosa' }, pagina: 40, vale: corpo, efeito: () => ({ dados: ['1d6'] }), quando: 'montado' },
    { id: 'escaramuca', nome: 'Escaramuça', de: { poder: 'escaramuca' }, pagina: 37, vale: (a, c) => !c.pesada,
      efeito: (a, c) => ({ dados: [c.tem('escaramuca-superior') ? '1d12' : '1d8'], notas: c.tem('escaramuca-superior') ? ['Escaramuça Superior'] : [] }),
      quando: (a, c) => `depois de se mover 6m ou mais, até o início do próximo turno (${c.tem('escaramuca-superior') ? '+5' : '+2'} na Defesa e Reflexos; não com armadura pesada)${a.distancia ? '; à distância, só em alcance curto' : ''}` },
    { id: 'ataque-acrobatico', nome: 'Ataque Acrobático', de: { poder: 'ataque-acrobatico' }, pagina: 33, vale: corpo, efeito: () => ({ ataque: 2, dano: 2 }), quando: 'ao se aproximar com salto ou pirueta (Acrobacia ou Atletismo) e atacar no mesmo turno' },
    { id: 'touche', nome: 'Touché', de: { poder: 'touche' }, pagina: 34, vale: (a) => a.corpo && a.leveOuAgil, efeito: () => ({ passos: 1, margem: 5, pm: 2 }), quando: 'ao se aproximar e atacar no mesmo turno' },
    { id: 'abusar-dos-fracos', nome: 'Abusar dos Fracos', de: { poder: 'abusar-dos-fracos' }, pagina: 33, efeito: () => ({ passos: 1 }), quando: 'contra criatura sob condição de medo' },
    { id: 'santificar-arma', nome: 'Santificar Arma', de: { poder: 'santificar-arma' }, pagina: 43,
      efeito: () => ({ passos: 1, atrAtaque: 'sab', atrDano: 'sab', pm: 3, notas: ['a arma fica mágica e ilumina 9m'] }), quando: 'ação de movimento; até o fim da cena' },
    // magias que o personagem conhece (custo e atributo de quem lança)
    { id: 'arma-magica', nome: 'Arma Mágica', de: { magia: 'arma-magica' }, pagina: 140, grupo: 'arma-magica',
      efeito: (a, c) => ({ ataque: 1, dano: 1, atrAtaque: c.magia.atributo, magia: true, pm: c.magia.custo, notas: ['a arma fica mágica'] }),
      quando: 'ação padrão, toque; até o fim da cena; o atributo da magia substitui o da arma no ataque se for maior' },
    { id: 'arma-magica-forte', nome: 'Arma Mágica reforçada', de: { magia: 'arma-magica' }, pagina: 140, grupo: 'arma-magica', vale: (a, c) => c.circulo >= 2,
      efeito: (a, c) => { const b = Math.max(1, Math.min(c.circulo, 1 + Math.floor((c.limitePM - c.magia.custo) / 2))); return { ataque: b, dano: b, atrAtaque: c.magia.atributo, magia: true, pm: c.magia.custo + 2 * (b - 1), notas: [`+2 PM por +1, até o ${c.circulo}º círculo`] }; },
      quando: 'ação padrão, toque; até o fim da cena' },
    { id: 'arma-magica-elemental', nome: 'Arma Mágica +1d6 elemental', de: { magia: 'arma-magica' }, pagina: 140, grupo: 'arma-magica',
      efeito: (a, c) => ({ ataque: 1, dano: 1, dados: ['1d6'], atrAtaque: c.magia.atributo, magia: true, pm: c.magia.custo + 2, notas: ['dano extra de ácido, eletricidade, fogo ou frio (escolha ao lançar)'] }),
      quando: 'ação padrão, toque; até o fim da cena' },
    { id: 'arma-magica-elemental-2d6', nome: 'Arma Mágica +2d6 elemental', de: { magia: 'arma-magica' }, pagina: 140, grupo: 'arma-magica', vale: (a, c) => c.magia.custo + 5 <= c.limitePM,
      efeito: (a, c) => ({ ataque: 1, dano: 1, dados: ['2d6'], atrAtaque: c.magia.atributo, magia: true, pm: c.magia.custo + 5, notas: ['+2 PM (+1d6) e +3 PM (muda para +2d6); ácido, eletricidade, fogo ou frio'] }),
      quando: 'ação padrão, toque; até o fim da cena' },
    { id: 'bencao', nome: 'Bênção', de: { magia: 'bencao' }, pagina: 142, grupo: 'bencao',
      efeito: (a, c) => ({ ataque: 1, dano: 1, magia: true, pm: c.magia.custo, notas: ['o texto diz "aliados": se vale para quem lança, o mestre decide'] }),
      quando: 'ação padrão; aliados em alcance curto, até o fim da cena' },
    { id: 'bencao-forte', nome: 'Bênção reforçada', de: { magia: 'bencao' }, pagina: 142, grupo: 'bencao', vale: (a, c) => c.circulo >= 2 && c.magia.custo + 2 <= c.limitePM,
      efeito: (a, c) => { const b = Math.max(1, Math.min(c.circulo, 1 + Math.floor((c.limitePM - c.magia.custo) / 2))); return { ataque: b, dano: b, magia: true, pm: c.magia.custo + 2 * (b - 1), notas: [`+2 PM por +1, até o ${c.circulo}º círculo`, 'o texto diz "aliados": se vale para quem lança, o mestre decide'] }; },
      quando: 'ação padrão; aliados em alcance curto, até o fim da cena' },
    { id: 'oracao', nome: 'Oração', de: { magia: 'oracao' }, pagina: 161,
      efeito: (a, c) => ({ ataque: 2, dano: 2, magia: true, cumulativa: true, pm: c.magia.custo, notas: ['o ataque é teste de perícia; acumula com outras magias', `custa também ${20 * c.magia.custo} PP em oferendas`] }),
      quando: 'ação padrão; você e aliados em alcance curto, enquanto sustentar' },
    { id: 'juramento-sagrado', nome: 'Juramento Sagrado', de: { magia: 'juramento-sagrado' }, pagina: 156,
      efeito: (a, c) => ({ ataque: 5, dados: ['2d8'], magia: true, pm: c.magia.custo, notas: ['–5 no ataque contra outros alvos'] }),
      quando: 'ação de movimento; contra o inimigo escolhido, até o fim da cena' },
    // situações para o montador de ataques (valem para qualquer personagem)
    { id: 'flanqueando', nome: 'Flanqueando', de: { situacao: true }, pagina: 195, vale: (a, c) => a.corpo && !c.tem('codigo-de-honra'), efeito: () => ({ ataque: 2, flanco: true }), quando: 'você e um aliado em lados opostos do alvo' },
    { id: 'investida', nome: 'Investida', de: { situacao: true }, pagina: 192, vale: corpo, efeito: () => ({ ataque: 2, investida: true }), quando: 'avança até o dobro do deslocamento em linha reta; –2 na Defesa até o próximo turno' },
    { id: 'bencao-aliado', nome: 'Bênção de um aliado', de: { situacao: true }, pagina: 142, efeito: () => ({ ataque: 1, dano: 1, magia: true }), quando: 'até o fim da cena' },
    { id: 'oracao-aliado', nome: 'Oração de um aliado', de: { situacao: true }, pagina: 161, efeito: () => ({ ataque: 2, dano: 2, magia: true, cumulativa: true }), quando: 'enquanto o aliado sustentar' },
  ];
  // nomes curtos para as 4 linhas de ataque da ficha oficial, que são estreitas
  const CURTO = {
    'ataque-poderoso': 'Poderoso', 'corte-lacerante': 'Lacerante', 'matador-de-gigantes': 'Matador', 'carga-de-cavalaria': 'Carga', 'mira-apurada': 'Mira',
    'ataque-furtivo': 'Furtivo', 'ataque-furtivo-flanco': 'Furtivo flanco', 'marca-da-presa': 'Marca', 'ataque-disciplinado': 'Disciplinado',
    'golpe-poderoso': 'Golpe Pod.', 'investida-imprudente': 'Inv. Imprudente', 'investida-destruidora': 'Inv. Destruidora', 'montaria-corajosa': 'Montaria',
    'ataque-acrobatico': 'Acrobático', 'abusar-dos-fracos': 'Abusar', 'santificar-arma': 'Santificada', 'arma-magica': 'A. Mágica', 'arma-magica-forte': 'A. Mágica+',
    'arma-magica-elemental': 'A. Mágica +1d6', 'arma-magica-elemental-2d6': 'A. Mágica +2d6', 'bencao-forte': 'Bênção+', 'juramento-sagrado': 'Juramento', flanqueando: 'flanco', 'bencao-aliado': 'Bênção', 'oracao-aliado': 'Oração',
  };
  formasAtaque.forEach((f) => { f.curto = CURTO[f.id] || f.nome; });
  // ações extras que dão mais um ataque: viram nota no passo Ataques e no anexo
  const acoesExtras = [
    { id: 'emboscar', de: { poder: 'emboscar' }, nome: 'Emboscar', texto: 'na 1ª rodada de cada combate, 2 PM: uma ação padrão a mais (mais um ataque)' },
    { id: 'ataque-extra', de: { habilidade: 'ataque-extra', classe: 'soldado' }, nome: 'Ataque Extra', texto: 'ao agredir, 2 PM: um ataque adicional (1/rodada)' },
    { id: 'frenesi', de: { poder: 'frenesi' }, nome: 'Frenesi', texto: 'em fúria, ao agredir, 2 PM: um ataque adicional (1/rodada)' },
  ];
  const sinalM = (n) => (n >= 0 ? '+' + n : '–' + Math.abs(n));

  G.mecanica = {
    formasAtaque, acoesExtras,
    totens,
    racas, classes, santos, tradicoes, origens, poderes, poderesParametro, poderesClasse, poderesClasseParametro, dinheiroPorNivel, terrenos: TERRENOS, armas, arcos, kitInicial, armadurasIniciais,
    efeitosItens, itensMagicos, faixaMagico, melhorias, precoMelhorias, precoMortifice, precoArcanium,
  };
})(typeof window !== 'undefined' ? window : globalThis);
