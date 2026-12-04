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
        grandao: { resumo: 'Tamanho Grande; soma For nos PV; armas normais ou aumentadas', efeitos: [{ t: 'tamanho', v: 'Grande' }, { t: 'pvAtr', a: 'for' }] },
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
        'forca-da-natureza': { desde: 20, resumo: 'Magias custam –2 PM e têm +2 na CD (dobra em terreno natural)' },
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
    'santa-crysnia': { resumo: 'Aprende Compreensão; abjuração e adivinhação custam –1 PM', efeitos: [{ t: 'magia', id: 'compreensao', atr: 'sab' }] },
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
    erudita: { resumo: '+1 magia inicial; só lança magias memorizadas', magiasExtras: 1 },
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
    amnesico: { resumo: 'Treinado em duas perícias à escolha do mestre; pode lembrar do passado', escolhas: [{ id: 'pericias', tipo: 'pericias', quantidade: 2, rotulo: 'Duas perícias (escolha do mestre)' }], itens: [{ livre: true, limitePP: 100, rotulo: 'Item à escolha do mestre (até 100 PP)' }] },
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
    esquiva: [{ t: 'defesa', v: 2 }, { t: 'pericia', p: 'reflexos', v: 2 }],
    vitalidade: [{ t: 'pvNivel', v: 1 }, { t: 'pericia', p: 'fortitude', v: 2 }],
    atletico: [{ t: 'pericia', p: 'atletismo', v: 2 }, { t: 'desloc', v: 3 }],
    glutao: [{ t: 'pvNivel', v: 1 }],
    investigador: [{ t: 'pericia', p: 'investigacao', v: 2 }, { t: 'somaAtrPericia', p: 'intuicao', a: 'int' }],
    'sentidos-agucados': [{ t: 'pericia', p: 'percepcao', v: 2 }],
    'vontade-de-ferro': [{ t: 'pmMeioNivel', v: 1 }, { t: 'pericia', p: 'vontade', v: 2 }],
    'saque-rapido': [{ t: 'pericia', p: 'iniciativa', v: 2 }],
    acrobatico: [{ t: 'atrPericiaMax', p: 'atletismo', a: 'des' }],
    encouracado: [{ t: 'defesa', v: 2, soPesada: true }],
    'estilo-de-arma-e-escudo': [{ t: 'escudoBonus', v: 2 }],
    'parede-de-escudos': [{ t: 'escudoBonus', v: 1 }],
    fanatico: [{ t: 'semReducaoArmaduraPesada' }],
    inexpugnavel: [{ t: 'resist', v: 2, soPesada: true }],
    'acuidade-com-arma': [{ t: 'acuidade' }],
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
    cimitarra: ['agil'], florete: ['agil'], rapieira: ['agil'], 'sabre-elfico': ['agil'], chicote: ['agil'], 'corrente-de-espinhos': ['agil', 'dupla'],
    'maca-de-guerra': ['desbalanceada'], marrao: ['desbalanceada'],
    alabarda: ['alongada'], 'bico-de-corvo': ['alongada'], 'lanca-montada': ['alongada'], 'martelo-longo': ['alongada'], pique: ['alongada'],
    bordao: ['dupla'],
  };
  const arcos = ['arco-curto', 'arco-longo', 'arco-de-guerra'];

  // Equipamento inicial de todo personagem de 1º nível (LB p. 95)
  const kitInicial = ['bolsa-de-lona', 'saco-de-dormir', 'traje-de-viajante'];
  const armadurasIniciais = ['armadura-de-couro', 'couro-batido', 'gibao-de-peles'];

  G.mecanica = { racas, classes, santos, tradicoes, origens, poderes, poderesParametro, poderesClasse, poderesClasseParametro, dinheiroPorNivel, terrenos: TERRENOS, armas, arcos, kitInicial, armadurasIniciais };
})(typeof window !== 'undefined' ? window : globalThis);
