// Testes do motor de regras com personagens conferidos à mão contra o livro.
// Uso: node ferramentas/testar.mjs
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
for (const f of ['js/dados/gerado.js', 'js/dados/mecanica.js', 'js/dados/montar.js', 'js/regras.js']) require(path.join(RAIZ, f));
const { regras: R, dados: D } = globalThis.GHANOR;

let falhas = 0, total = 0;
const igual = (nome, obtido, esperado) => {
  total++;
  const ok = JSON.stringify(obtido) === JSON.stringify(esperado);
  if (!ok) { falhas++; console.log(`  FALHOU ${nome}: obtido ${JSON.stringify(obtido)}, esperado ${JSON.stringify(esperado)}`); }
};
const caso = (nome, fn) => { console.log('• ' + nome); fn(); };

if (D.problemas.length) { console.log('Problemas nos dados:', D.problemas); falhas++; }

caso('Humano soldado escudeiro (compra por pontos)', () => {
  const e = R.estadoNovo();
  e.atributos.base = { for: 3, des: 2, con: 2, int: 1, sab: 1, car: -1 }; // 4+2+2+1+1-1 = 9
  e.raca = 'humano'; e.classe = 'soldado'; e.origem = 'escudeiro';
  e.escolhas['raca:atributos'] = ['for', 'con', 'sab'];
  e.escolhas['raca.versatil:versatil'] = { pericias: ['atletismo', 'intimidacao'] };
  e.escolhas['classe:ou0'] = 'luta';
  e.escolhas['classe:pericias'] = ['cavalgar', 'iniciativa'];
  e.escolhas['int:pericias'] = ['guerra'];
  e.equipamento = { ...e.equipamento, armaSimples: 'lanca', armaMarcial: 'espada-longa', armadura: 'couro-batido', dinheiroInicial: 14, origem: { 0: 1 } };
  let f = R.calcular(e);
  igual('pontos gastos', f.pontosGastos, 9);
  igual('atributos', f.atributos, { for: 4, des: 2, con: 3, int: 1, sab: 2, car: -1 });
  igual('PV (20 + Con 3)', f.pv, 23);
  igual('PM (3)', f.pm, 3);
  igual('dois escudos em uso geram aviso', f.avisos.some((a) => /Mais de um escudo/.test(a)), true);
  // 10 + Des 2 + couro batido 3 + escudo leve 1 (o primeiro em uso) + Escudeiro 2
  igual('Defesa', f.defesa.total, 18);
  igual('Percepção treinada (origem)', f.pericia('percepcao').treinada, true);
  // Percepção: 0 + Sab 2 + treino 2 + elmo pesado sem proficiência em armadura pesada (–5)
  igual('Percepção total com elmo pesado', f.pericia('percepcao').total, 2 + 2 - 5);
  igual('Luta: 0 + For 4 + 2', f.pericia('luta').total, 6);
  igual('Furtividade com penalidade (couro batido –1, escudo leve –1)', f.pericia('furtividade').total, 0 + 2 - 2);
  const espada = f.ataques.find((a) => a.nome === 'Espada longa');
  igual('ataque espada longa', espada.testeTexto, '+6');
  igual('dano espada longa', espada.dano, '1d8+4');
  igual('deslocamento', f.deslocamento, 9);
  // brunea sem proficiência: penalidade vale em Luta (LB p. 107) e deslocamento cai 3m
  e.equipamento.armadura = 'brunea';
  e.equipamento.emUso = { 'inicial.escudo': false };
  f = R.calcular(e);
  igual('Luta com brunea não proficiente (só a penalidade da brunea, –2)', f.pericia('luta').total, 4);
  igual('Defesa com brunea: 10 + 5 + escudo pesado 2 + 2', f.defesa.total, 19);
  igual('deslocamento com armadura pesada', f.deslocamento, 6);
  igual('aviso de não proficiência', f.avisos.some((a) => /armaduras pesadas/.test(a)), true);
});

caso('Elfo mago (Erudita) com origem Discípulo Arcano', () => {
  const e = R.estadoNovo();
  e.atributos.base = { for: -1, des: 1, con: 1, int: 4, sab: 2, car: 0 }; // -1+1+1+7+2 = 10
  e.raca = 'elfo'; e.classe = 'mago'; e.origem = 'discipulo-arcano';
  e.escolhas['classe:tradicao'] = 'erudita';
  e.escolhas['classe:pericias'] = ['conhecimento', 'investigacao'];
  e.escolhas['int:pericias'] = ['percepcao', 'nobreza', 'intuicao', 'guerra'];
  e.magias = ['seta-infalivel', 'armadura-magica', 'alarme', 'visao-mistica'];
  const f = R.calcular(e);
  igual('atributos', f.atributos, { for: -1, des: 2, con: 0, int: 4, sab: 4, car: 0 });
  igual('PV mago (8 + Con 0)', f.pv, 8);
  igual('PM: 5 + Sab 4 (Magia Antiga) + 1 elfo', f.pm, 10);
  igual('Misticismo treinado em dobro vira +2 (origem)', f.pericia('misticismo').outros, 2);
  igual('Misticismo usa Sab (elfo)', f.pericia('misticismo').atributo, 'sab');
  igual('Diplomacia –5', f.pericia('diplomacia').total, 0 + 0 - 5);
  igual('deslocamento 12m', f.deslocamento, 12);
  igual('CD arcana 10 + Sab 4 + 1', f.magias[0].cd, 15);
  igual('4 magias (Erudita)', f.pendencias.filter((p) => p.passo === 'magias').length, 0);
  igual('carga limite For –1', f.limiteCarga, 9);
});

caso('Anão clérigo de Santa Crysnia, acólito', () => {
  const e = R.estadoNovo();
  e.atributos.base = { for: 1, des: 0, con: 2, int: 0, sab: 3, car: 0 }; // 1+2+4 = 7 → sobra 3
  e.raca = 'anao'; e.classe = 'clerigo'; e.origem = 'acolito';
  e.escolhas['classe:santo'] = 'santa-crysnia';
  const f = R.calcular(e);
  igual('PV: 16 + Con 4 + 1 (anão)', f.pv, 21);
  igual('PM: 5 + Sab 3 + 1 (acólito)', f.pm, 9);
  igual('Religião treinada (classe) + origem = +2', f.pericia('religiao').outros, 2);
  igual('Compreensão concedida', f.magias.some((m) => m.id === 'compreensao'), true);
  igual('deslocamento 6m', f.deslocamento, 6);
  igual('sobram pontos', f.pendencias.some((p) => p.passo === 'atributos'), true);
  const lista = R.listaDeMagiasDaClasse(e, f.classe);
  igual('lista de Crysnia 1º círculo (sem Mensagem Secreta corrigida p/ 1º)', lista.ids.includes('mensagem-secreta'), true);
});

caso('Meio-elfo nobre com duas origens', () => {
  const e = R.estadoNovo();
  e.atributos.base = { for: 0, des: 1, con: 1, int: 1, sab: 1, car: 3 }; // 1+1+1+1+4 = 8
  e.raca = 'meio-elfo'; e.classe = 'nobre'; e.origem = 'artista';
  e.escolhas['raca:atributos'] = ['int'];
  e.escolhas['raca.longa-infancia:origem'] = 'trapaceiro';
  e.escolhas['classe:ou0'] = 'diplomacia';
  const f = R.calcular(e);
  igual('Car 5', f.atributos.car, 5);
  igual('Enganação: treinada (Artista) + 2 (Trapaceiro repete)', [f.pericia('enganacao').treinada, f.pericia('enganacao').outros], [true, 2]);
  igual('Defesa usa Car (Autoconfiança)', f.defesa.atributo, 'car');
  igual('Intuição +2 (Sentidos Ancestrais)', f.pericia('intuicao').outros, 2);
});

caso('Meio-elfo repetindo a origem na Longa Infância (LB p. 22; acúmulo LB p. 183)', () => {
  const base = (origem) => {
    const e = R.estadoNovo();
    e.atributos.base = { for: 0, des: 1, con: 1, int: 1, sab: 1, car: 3 };
    e.raca = 'meio-elfo'; e.classe = 'nobre'; e.origem = origem;
    e.escolhas['raca:atributos'] = ['int'];
    e.escolhas['classe:ou0'] = 'diplomacia';
    return e;
  };
  // Herdeiro duas vezes: +3 PV uma vez só, dois poderes gerais diferentes
  let e = base('herdeiro');
  e.escolhas['origem:poder'] = { id: 'esquiva' };
  const semSegunda = R.calcular(e);
  e.escolhas['raca.longa-infancia:origem'] = 'herdeiro';
  e.escolhas['origem2:poder'] = { id: 'acuidade-com-arma' };
  let f = R.calcular(e);
  igual('Herdeiro x2: PV igual ao de uma vez só', f.pv, semSegunda.pv);
  igual('Herdeiro x2: os dois poderes entram', ['esquiva', 'acuidade-com-arma'].every((id) => f.poderes.some((p) => p.poder.id === id)), true);
  igual('Herdeiro x2: sem pendência da Longa Infância', f.pendencias.some((p) => /Longa Infância/.test(p.texto)), false);
  e.escolhas['origem2:poder'] = { id: 'esquiva' };
  f = R.calcular(e);
  igual('Herdeiro x2: o mesmo poder duas vezes gera aviso', f.avisos.some((a) => /Esquiva foi escolhido duas vezes/.test(a)), true);

  // Acólito duas vezes: nada acumula e o app avisa
  e = base('acolito');
  const umaVez = R.calcular(e);
  e.escolhas['raca.longa-infancia:origem'] = 'acolito';
  f = R.calcular(e);
  igual('Acólito x2: PM igual ao de uma vez só', f.pm, umaVez.pm);
  igual('Acólito x2: Religião sem +2 da repetição', f.pericia('religiao').outros, umaVez.pericia('religiao').outros);
  igual('Acólito x2: aviso de que não muda nada', f.avisos.some((a) => /não muda nada/.test(a)), true);

  // Predestinado duas vezes: o segundo +1 tem que ir para outro atributo
  e = base('predestinado');
  e.escolhas['origem:atributo'] = ['for'];
  e.escolhas['raca.longa-infancia:origem'] = 'predestinado';
  e.escolhas['origem2:atributo'] = ['for'];
  f = R.calcular(e);
  igual('Predestinado x2 no mesmo atributo: For +1 só', f.atributos.for, 1);
  igual('Predestinado x2 no mesmo atributo: pendência', f.pendencias.some((p) => /2ª vez/.test(p.texto)), true);
  e.escolhas['origem2:atributo'] = ['des'];
  f = R.calcular(e);
  igual('Predestinado x2 em atributos diferentes: For 1, Des 2', [f.atributos.for, f.atributos.des], [1, 2]);
  igual('Predestinado x2 em atributos diferentes: sem pendência', f.pendencias.some((p) => /2ª vez/.test(p.texto)), false);

  // Receptáculo duas vezes: a segunda magia tem que ser outra
  const [m1, m2] = Object.values(D.magias).filter((m) => (m.circulo || 1) === 1).map((m) => m.id);
  e = base('receptaculo');
  e.escolhas['origem:magia'] = { id: m1, atr: 'car' };
  e.escolhas['raca.longa-infancia:origem'] = 'receptaculo';
  e.escolhas['origem2:magia'] = { id: m1, atr: 'car' };
  f = R.calcular(e);
  igual('Receptáculo x2 com a mesma magia: ela entra uma vez', f.magias.filter((m) => m.id === m1).length, 1);
  igual('Receptáculo x2 com a mesma magia: pendência', f.pendencias.some((p) => /2ª vez/.test(p.texto)), true);
  e.escolhas['origem2:magia'] = { id: m2, atr: 'car' };
  f = R.calcular(e);
  igual('Receptáculo x2 com magias diferentes: as duas entram', [m1, m2].every((id) => f.magias.some((m) => m.id === id)), true);

  // Aprendiz de Artesão duas vezes no mesmo Ofício: aviso, sem +2
  e = base('aprendiz-de-artesao');
  e.escolhas['origem:oficio'] = 'ferreiro';
  e.escolhas['raca.longa-infancia:origem'] = 'aprendiz-de-artesao';
  e.escolhas['origem2:oficio'] = 'ferreiro';
  f = R.calcular(e);
  igual('Aprendiz de Artesão x2 no mesmo Ofício: aviso de repetição', f.avisos.some((a) => /duas vezes/.test(a)), true);

  // Amigo dos Animais duas vezes: o animal é item, então a segunda vez não pede nada
  e = base('amigo-dos-animais');
  e.escolhas['raca.longa-infancia:origem'] = 'amigo-dos-animais';
  f = R.calcular(e);
  igual('Amigo dos Animais x2: sem escolha de animal na segunda vez', f.fontes.find((x) => x.chave === 'origem2').escolhas.length, 0);
});

caso('Hobgoblin bucaneiro com poder de combate e Criança da Guerra', () => {
  const e = R.estadoNovo();
  e.atributos.base = { for: 1, des: 3, con: 1, int: 0, sab: 0, car: 2 }; // 1+4+1+2 = 8
  e.raca = 'hobgoblin'; e.classe = 'bucaneiro'; e.origem = 'crianca-da-guerra';
  e.escolhas['raca.militarista:poder'] = { id: 'esquiva' };
  e.escolhas['origem:poder'] = { id: 'acuidade-com-arma' };
  e.equipamento = { ...e.equipamento, armaSimples: 'adaga', armaMarcial: 'florete', armadura: 'couro-batido', dinheiroInicial: 10, origem: { 0: 'cimitarra' } };
  const f = R.calcular(e);
  igual('Des 4, Car 1', [f.atributos.des, f.atributos.car], [4, 1]);
  // 10 + Des 4 + couro batido 3 + Esquiva 2 + Insolência min(Car 1, nível 1)=1
  igual('Defesa', f.defesa.total, 20);
  igual('RD do Couro Duro = Con limitada pelo nível', f.rd, 1);
  const florete = f.ataques.find((a) => a.nome === 'Florete');
  igual('florete com Acuidade usa Des no ataque e dano', [florete.testeTexto, florete.dano], ['+4', '1d6+4']);
  igual('Intimidação usa Con', f.pericia('intimidacao').atributo, 'con');
  igual('Reflexos com Esquiva: 0 + 4 + 2 + 2', f.pericia('reflexos').total, 8);
});

caso('Pré-requisitos de poderes', () => {
  const fake = { atributos: { for: 1, des: 0, con: 0, int: 0, sab: 0, car: 0 }, treinadas: ['pontaria'], nivel: 1, classe: null, prof: new Set(), conjurador: false, circuloMax: 0, poderesIds: ['alquimista-eximio'] };
  igual('For 1, Pontaria, Alquimista Exímio', R.avaliarPreRequisito('For 1, treinado em Pontaria, Alquimista Exímio', fake).ok, true);
  igual('Des 1 falha', R.avaliarPreRequisito('Des 1', fake).ok, false);
  igual('5º nível falha', R.avaliarPreRequisito('Comandar, 5º nível de personagem', fake).ok, false);
  igual('lançar magias falha', R.avaliarPreRequisito('lançar magias', fake).ok, false);
});

caso('Raças da Dragão Brasil', () => {
  const e = R.estadoNovo();
  e.atributos.base = { for: 0, des: 1, con: 1, int: 2, sab: 0, car: 3 }; // 1+1+2+4 = 8
  e.raca = 'cambionte'; e.classe = 'bardo'; e.origem = 'artista';
  const f = R.calcular(e);
  igual('Int 4, Car 5', [f.atributos.int, f.atributos.car], [4, 5]);
  igual('Enfeitiçar concedida (Car)', f.magias.find((m) => m.id === 'enfeiticar').atributo, 'car');
  igual('PM bardo: 4 + Car 5', f.pm, 9);
  e.raca = 'nefilim';
  const g = R.calcular(e);
  igual('Nefilim +2 em Fortitude', g.pericia('fortitude').outros, 2);
});

caso('Anão bárbaro de 5º nível', () => {
  const e = R.estadoNovo();
  e.nivel = 5;
  e.atributos.base = { for: 3, des: 2, con: 2, int: 0, sab: 1, car: 1 }; // 4+2+2+0+1+1 = 10
  e.raca = 'anao'; e.classe = 'barbaro'; e.origem = 'escudeiro';
  e.escolhas['classe:pericias'] = ['atletismo', 'iniciativa', 'intimidacao', 'percepcao'];
  e.escolhas['int:pericias'] = ['sobrevivencia'];
  e.equipamento = { ...e.equipamento, armaSimples: 'lanca', armaMarcial: 'espada-longa', armadura: 'couro-batido', origem: { 0: 1 } };
  let f = R.calcular(e);
  igual('atributos com anão', [f.atributos.for, f.atributos.con], [3, 4]);
  // 24 + Con 4 no 1º; 4 níveis × (6 + 4); Moldado nas Rochas +1 por nível
  igual('PV no 5º nível', f.pv, 24 + 4 + 4 * 10 + 5);
  igual('PM no 5º nível (3 × 5)', f.pm, 15);
  igual('patamar', f.patamar, 'Veterano');
  igual('RD do bárbaro no 5º', f.rd, 2);
  igual('Luta: ½ nível 2 + For 3 + treino 2', f.pericia('luta').total, 7);
  igual('Instinto Selvagem soma +1 em Percepção', f.pericia('percepcao').detalhes.find((x) => x.de === 'Instinto Selvagem').v, 1);
  igual('dinheiro do 5º nível sem 4d6', f.equipamento.partesDinheiro[0].v, 2000);
  igual('sem pendência de 4d6 acima do 1º nível', f.pendencias.some((p) => /4d6/.test(p.texto)), false);
  igual('quatro vagas de poder pendentes', f.pendencias.filter((p) => /^Poder do \d+º nível$/.test(p.texto)).length, 4);
  igual('Aumento de Atributo existe para o bárbaro', !!D.classesPorId.barbaro.poderesClassePorId['aumento-de-atributo'], true);
  e.escolhas[R.chaveVaga(2)] = { fonte: 'classe', id: 'aumento-de-atributo', param: 'for' };
  e.escolhas[R.chaveVaga(3)] = { fonte: 'classe', id: 'aumento-de-atributo', param: 'for' };
  e.escolhas[R.chaveVaga(4)] = { fonte: 'geral', id: 'vitalidade' };
  e.escolhas[R.chaveVaga(5)] = { fonte: 'classe', id: 'aumento-de-atributo', param: 'con' };
  f = R.calcular(e);
  igual('For com dois aumentos', f.atributos.for, 5);
  igual('aviso de aumento repetido no mesmo patamar', f.avisos.some((a) => /Aumento de Atributo em Força duas vezes no patamar Iniciante/.test(a)), true);
  igual('aumento da Con no 5º muda PV de todos os níveis', f.pv, 24 + 5 + 4 * 11 + 5 + (D.poderesPorId.vitalidade ? f.pvDet.filter((x) => x.de === 'Vitalidade').reduce((s, x) => s + x.v, 0) : 0));
  igual('no 3º nível o aumento do 5º ainda não valia', f.contextoNoNivel(3).atributos.con, 4);
  igual('no 3º nível o aumento do 2º já valia', f.contextoNoNivel(3).atributos.for, 4);
  igual('nenhuma vaga pendente', f.pendencias.some((p) => /^Poder do/.test(p.texto)), false);
  e.nivel = 7;
  f = R.calcular(e);
  igual('treino +4 no 7º nível', f.pericia('luta').treino, 4);
  igual('vagas 6 e 7 pendentes', f.pendencias.filter((p) => /^Poder do [67]º nível$/.test(p.texto)).length, 2);
  e.nivel = 11;
  f = R.calcular(e);
  igual('RD do bárbaro no 11º', f.rd, 6);
});

caso('Humano mago (Erudita) de 5º nível', () => {
  const e = R.estadoNovo();
  e.nivel = 5;
  e.atributos.base = { for: -1, des: 2, con: 2, int: 4, sab: 1, car: 0 };
  e.raca = 'humano'; e.classe = 'mago'; e.origem = 'estudioso';
  e.escolhas['raca:atributos'] = ['int', 'des', 'con'];
  e.escolhas['classe:tradicao'] = 'erudita';
  let f = R.calcular(e);
  igual('círculo máximo no 5º', f.circuloMax, 2);
  igual('magias conhecidas: 3 + 4 níveis + Erudita (1 + 1 do 2º círculo, LB p. 55)', f.qtdMagias, 9);
  igual('PM: 5 × 5 + Int 5', f.pm, 30);
  const lista = R.listaDeMagiasDaClasse(e, f.classe);
  igual('lista traz o 2º círculo', lista.porCirculo[2].length > 0, true);
  e.magias = [lista.porCirculo[2][0]];
  e.nivel = 1;
  f = R.calcular(e);
  igual('magia de 2º círculo no 1º nível gera aviso', f.avisos.some((a) => /2º círculo; no 1º nível/.test(a)), true);
  igual('CD sobe com o nível', R.calcular({ ...e, nivel: 6 }).cdBase, 13);
});

caso('Cavaleiro bastião e soldado de choque', () => {
  const e = R.estadoNovo();
  e.nivel = 5;
  e.atributos.base = { for: 3, des: 0, con: 3, int: 0, sab: 1, car: 0 };
  e.raca = 'humano'; e.classe = 'cavaleiro'; e.origem = 'escudeiro';
  e.escolhas['classe.caminho-do-cavaleiro:caminho'] = 'bastião';
  e.equipamento = { ...e.equipamento, armaSimples: 'lanca', armaMarcial: 'espada-longa', armadura: 'brunea', origem: { 0: 1 } };
  let f = R.calcular(e);
  igual('Bastião com armadura pesada: RD 5', f.rd, 5);
  e.equipamento.armadura = 'couro-batido';
  f = R.calcular(e);
  igual('Bastião sem armadura pesada: sem RD', f.rd, 0);
  e.escolhas['classe.caminho-do-cavaleiro:caminho'] = 'montaria';
  f = R.calcular(e);
  igual('Montaria vira item', f.equipamento.itens.some((i) => /Cavalo de guerra veterano/.test(i.nome)), true);
  delete e.escolhas['classe.caminho-do-cavaleiro:caminho'];
  f = R.calcular(e);
  igual('Caminho do Cavaleiro sem escolha vira pendência no passo Classe', f.pendencias.some((p) => p.passo === 'classe' && /Caminho/.test(p.texto)), true);
  e.nivel = 2;
  f = R.calcular(e);
  igual('Caminho do Cavaleiro só a partir do 5º', f.pendencias.some((p) => /Caminho/.test(p.texto)), false);
});

caso('Aberrante troca poder de classe por mutação', () => {
  const e = R.estadoNovo();
  e.nivel = 3;
  e.atributos.base = { for: 2, des: 2, con: 2, int: 0, sab: 1, car: 2 };
  e.raca = 'aberrante'; e.classe = 'ladino'; e.origem = 'amnesico';
  e.escolhas['raca.mutacoes:mutacoes'] = ['ascetico', 'couro-rochoso', 'mordida', 'veloz'];
  e.escolhas[R.chaveVaga(2)] = { fonte: 'mutacao', id: 'musculoso' };
  let f = R.calcular(e);
  igual('mutação do 2º nível soma For', f.atributos.for, 3);
  igual('mutação do 2º nível marcada com a vaga', f.fontes.find((x) => x.chave === 'mutacao.musculoso').nivelVaga, 2);
  igual('ataque furtivo no 3º nível', f.fontes.find((x) => x.chave === 'classe.ataque-furtivo').resumo.includes('2d6'), true);
  e.escolhas[R.chaveVaga(3)] = { fonte: 'mutacao', id: 'ascetico' };
  f = R.calcular(e);
  igual('mutação repetida não soma duas vezes', f.atributos.sab, 1 + 1);
});

caso('Multiclasse: Helat, ladina 3 / soldada 1 (LB p. 25)', () => {
  const e = R.estadoNovo();
  e.nivel = 4;
  e.atributos.base = { for: 1, des: 3, con: 2, int: 1, sab: 0, car: 0 };
  e.raca = 'humano'; e.classe = 'ladino'; e.origem = 'amnesico';
  e.escolhas['raca:atributos'] = ['for', 'sab', 'car'];
  e.classeNoNivel = { 4: 'soldado' };
  let f = R.calcular(e);
  igual('rótulo das classes', f.rotuloClasses, 'Ladino 3 / Soldado 1');
  igual('nível de personagem é a soma', f.nivel, 4);
  // 12 + Con 2 no 1º de ladino; 2 × (3 + 2) nos seguintes; o 1º de soldado dá 5 + 2, não 20
  igual('PV: 1º nível de soldado dá PV de nível seguinte', f.pv, 14 + 10 + 7);
  igual('PM somados: 4 × 3 + 3 × 1', f.pm, 15);
  igual('sem proficiências do soldado', [...f.prof].sort(), D.classesPorId.ladino.proficiencias.slice().sort());
  igual('sem perícias do soldado (Fortitude)', f.treinadas.includes('fortitude'), false);
  igual('vagas só do 2º nível na classe em diante', f.vagasNivel, [2, 3]);
  igual('habilidades de soldado de 1º nível', f.fontes.some((x) => x.tipo === 'habilidade-classe' && x.classeId === 'soldado' && x.desde === 1), true);
  igual('nada de soldado acima do 1º nível dele', f.fontes.some((x) => x.classeId === 'soldado' && x.desde > 1), false);
  igual('ataque furtivo pelo nível de ladino (3º)', f.fontes.find((x) => x.chave === 'classe.ataque-furtivo').resumo.includes('2d6'), true);
  igual('pré-requisito de nível de classe: 1º de soldado vale no 4º', R.avaliarPreRequisito('1º nível de soldado', f.contextoNoNivel(4)).ok, true);
  igual('... e ainda não valia no 3º', R.avaliarPreRequisito('1º nível de soldado', f.contextoNoNivel(3)).ok, false);
  igual('4º nível de ladino não se cumpre com personagem de 4º', R.avaliarPreRequisito('4º nível de ladino', f.contextoNoNivel(4)).ok, false);
  e.nivel = 5;
  e.classeNoNivel = { 4: 'soldado', 5: 'soldado' };
  const poderSoldado = D.classesPorId.soldado.poderesClasse.find((p) => !p.preRequisito && !p.parametro && !p.efeitos.length);
  e.escolhas[R.chaveVaga(5)] = { fonte: 'classe', id: poderSoldado.id };
  f = R.calcular(e);
  igual('2º nível de soldado abre vaga de poder de soldado', f.vagasNivel, [2, 3, 5]);
  igual('poder da vaga vem da lista do soldado', f.poderes.some((p) => p.poder.id === poderSoldado.id && p.classeId === 'soldado'), true);
  igual('troca de nível além do atual é ignorada', R.calcular({ ...e, nivel: 3 }).rotuloClasses, 'Ladino 3');
  igual('sem classe principal não há multiclasse', R.progressao({ ...e, classe: null }).ordem, []);
});

caso('Multiclasse com duas classes que lançam magias', () => {
  const e = R.estadoNovo();
  e.nivel = 5;
  e.atributos.base = { for: -1, des: 1, con: 1, int: 3, sab: 2, car: 0 };
  e.raca = 'humano'; e.classe = 'mago'; e.origem = 'estudioso';
  e.escolhas['raca:atributos'] = ['for', 'des', 'car'];
  e.escolhas['classe:tradicao'] = 'erudita';
  const santo = D.santos.find((s) => s.fonte === 'LB');
  e.escolhas['classe:santo'] = santo.id;
  e.classeNoNivel = { 4: 'clerigo', 5: 'clerigo' };
  let f = R.calcular(e);
  igual('rótulo', f.rotuloClasses, 'Mago 3 / Clérigo 2');
  igual('duas conjurações', f.conjuracoes.map((c) => c.classe.id), ['mago', 'clerigo']);
  igual('magias do mago: 3 + 2 + Erudita', f.conjuracoes[0].qtd, 6);
  igual('magias do clérigo: 3 + 1', f.conjuracoes[1].qtd, 4);
  igual('limite de PM por classe', f.conjuracoes.map((c) => c.limitePM), [3, 2]);
  igual('CD usa o nível de personagem', f.conjuracoes.map((c) => c.cd), [10 + 2 + 3, 10 + 2 + 2]);
  // 5 × 3 + 5 × 2 + Int 3 + Sab 2
  igual('PM: classes somadas e os dois atributos', f.pm, 15 + 10 + 3 + 2);
  // 8 + Con 1; mago 2 × (2 + 1); clérigo 2 × (4 + 1)
  igual('PV', f.pv, 9 + 6 + 10);
  igual('santo do clérigo secundário entra', !!f.santo, true);
  igual('pendência separada por classe', f.pendencias.filter((p) => p.passo === 'magias').map((p) => p.texto), ['Escolha 6 magia(s) de mago', 'Escolha 4 magia(s) de clérigo']);
  const listaC = R.listaDeMagiasDaClasse(e, D.classesPorId.clerigo, 2);
  e.magiasDe = { clerigo: [listaC.porCirculo[2][0]] };
  f = R.calcular(e);
  igual('magia do clérigo guardada à parte', f.magias.filter((m) => m.classeId === 'clerigo').length, 1);
  igual('círculo pelo nível de clérigo', f.avisos.some((a) => /com 2 níveis de clérigo você lança até o 1º/.test(a)), true);
  const pm = D.classesPorId.mago.poderesClassePorId['poder-magico'];
  e.escolhas[R.chaveVaga(2)] = { fonte: 'classe', id: 'poder-magico' };
  f = R.calcular(e);
  igual('Poder Mágico: +1 PM por nível de mago, não de personagem', f.pmDet.find((x) => x.de === pm.nome).v, 3);
});

// ---------- itens que o personagem já tem ----------
const guerreiro = () => {
  const e = R.estadoNovo();
  e.atributos.base = { for: 2, des: 2, con: 1, int: 0, sab: 0, car: 0 };
  e.raca = 'humano'; e.classe = 'soldado';
  e.escolhas['raca:atributos'] = ['for', 'con', 'sab'];
  e.equipamento = { ...e.equipamento, armaSimples: 'adaga', armaMarcial: 'espada-longa', armadura: null, dinheiroInicial: 10 };
  return e;
};

caso('Itens mágicos mudam os atributos e não acumulam entre si (LB p. 277)', () => {
  const e = guerreiro();
  e.equipamento.possuidos = [{ magico: 'cinto-do-gigante' }, { magico: 'manoplas-do-ogro' }, { magico: 'anel-da-protecao' }, { magico: 'colar-guardiao' }];
  let f = R.calcular(e);
  igual('Força 3 + Cinto do Gigante 2 (Manoplas do Ogro +1 não soma)', f.atributos.for, 5);
  igual('detalhe da Força cita o cinto', f.atrDetalhe.for.map((x) => x.de).includes('Cinto do Gigante'), true);
  igual('carga sobe com a Força', f.limiteCarga, 20);
  igual('Defesa: Colar Guardião +5, o anel +2 não soma', f.defesa.detalhes, [{ de: 'Colar Guardião', v: 5 }]);
  const man = f.equipamento.itens.find((i) => i.magico && i.magico.id === 'manoplas-do-ogro');
  igual('relatório das manoplas explica', /não soma com Cinto do Gigante/.test(man.relatorio.ignorados[0]), true);
  igual('dano corpo a corpo usa a Força nova', f.ataques.find((a) => a.nome === 'Espada longa').dano, '1d8+5');
  e.equipamento.possuidos.push({ magico: 'botas-velozes' });
  f = R.calcular(e);
  igual('quinto item vestido não dá benefício', f.deslocamento, 9);
  igual('aviso de itens vestidos', f.avisos.some((a) => /5 itens vestidos/.test(a)), true);
  e.equipamento.possuidos[1].emUso = false;
  f = R.calcular(e);
  igual('tirando as manoplas, as botas valem', f.deslocamento, 12);
  e.equipamento.possuidos = [{ magico: 'amuleto-da-robustez' }, { magico: 'anel-do-sustento' }];
  f = R.calcular(e);
  // soldado: 20 + Con (2 + 2); Anel do Sustento +10
  igual('Constituição do amuleto entra nos PV, e o anel soma 10', f.pv, 24 + 10);
});

caso('Vestuário, ferramentas e melhorias Aprimorado/Magistral (LB p. 114–116 e 122)', () => {
  const e = guerreiro();
  e.classe = 'ladino';
  e.equipamento.possuidos = [{ ref: 'luva-de-pelica', melhorias: ['aprimorado'] }, { ref: 'farrapos-de-ermitao' }];
  e.equipamento.compras = [{ ref: 'luva-de-pelica', qtd: 1 }];
  let f = R.calcular(e);
  igual('luva aprimorada: +2 em Ladinagem; a comprada (+1) não soma', f.pericia('ladinagem').detalhes, [{ de: 'Luva de pelica (aprimorado)', v: 2 }]);
  igual('farrapos: –2 em Diplomacia', f.pericia('diplomacia').outros, -2);
  igual('farrapos: +2 em Adestramento', f.pericia('adestramento').outros, 2);
  igual('vestidos contados', f.vestidos, 3);
  e.equipamento.possuidos[0].melhorias = ['aprimorado', 'magistral', 'banhado-a-ouro'];
  f = R.calcular(e);
  igual('magistral: +3 no total', f.pericia('ladinagem').outros, 3);
  igual('banhado a ouro +2 soma com os –2 dos farrapos', f.pericia('diplomacia').outros, 0);
  e.equipamento.possuidos.push({ ref: 'casaco-longo' });
  f = R.calcular(e);
  igual('casaco longo: penalidade de armadura –2', f.pericia('acrobacia').outros, -2);
  e.equipamento.compras = [];
  e.equipamento.possuidos = [{ ref: 'maleta-de-medicamentos', melhorias: ['aprimorado'] }, { ref: 'ferramentas-de-ladrao', melhorias: ['aprimorado'] }, { ref: 'colecao-de-livros', param: 'misticismo', melhorias: ['aprimorado'] }];
  f = R.calcular(e);
  igual('maleta aprimorada: +1 em Cura', f.pericia('cura').outros, 1);
  igual('ferramentas de ladrão: o bônus vira nota (só para abrir fechaduras)', [f.pericia('ladinagem').outros, f.equipamento.itens.find((i) => i.ref === 'ferramentas-de-ladrao').notas[0]], [0, '+1 em Ladinagem para abrir fechaduras e sabotar']);
  igual('coleção de livros de Misticismo aprimorada: +2', f.pericia('misticismo').outros, 2);
  const traje = R.melhoriasDoItem({ ref: 'traje-de-viajante', melhorias: [] });
  igual('traje sem perícia não aceita Aprimorado', traje.find((m) => m.id === 'aprimorado').motivo, 'o item não dá bônus em perícia');
});

caso('Armas superiores, Arcanium e armas mágicas (LB p. 122–125 e 282)', () => {
  const e = guerreiro();
  e.equipamento.possuidos = [{ ref: 'espada-longa', melhorias: ['certeira', 'pungente', 'cruel', 'precisa'] }];
  let f = R.calcular(e);
  const comum = f.ataques.find((a) => a.nome === 'Espada longa');
  const sup = f.ataques.find((a) => a.nome === 'Espada longa (certeira, pungente, cruel, precisa)');
  igual('pungente: +2 no ataque (não +3)', sup.teste - comum.teste, 2);
  igual('cruel: +1 no dano', sup.dano, '1d8+4');
  igual('precisa: margem 18', sup.critico, '18');
  igual('preço com 4 melhorias (exemplo do livro: 18.015 PP)', f.equipamento.itens.find((i) => i.possuido).valor, 18015);
  igual('preço com 1 melhoria (315 PP)', R.valorSuperior(D.catalogo['espada-longa'], 1, false, 0), 315);
  const ops = R.melhoriasDoItem({ ref: 'espada-longa', melhorias: ['precisa'] });
  igual('maciça não combina com precisa', ops.find((m) => m.id === 'macica').motivo, 'não combina com Precisa');
  igual('pungente exige certeira', ops.find((m) => m.id === 'pungente').motivo, 'exige Certeira');
  igual('mira telescópica só em arma de disparo', ops.find((m) => m.id === 'mira-telescopica').motivo, 'só arma de disparo');
  igual('desmarcar Certeira tira Pungente', R.dependentesDe('certeira', ['certeira', 'pungente', 'cruel']), ['certeira', 'pungente']);
  e.equipamento.possuidos = [{ ref: 'espada-longa', melhorias: ['certeira'], arcanium: { magia: null } }, { magico: 'corta-almas' }, { ref: 'arco-longo', melhorias: ['mira-telescopica', 'macica'] }];
  f = R.calcular(e);
  const arc = f.ataques.find((a) => /Arcanium/.test(a.nome));
  igual('Arcanium: +2 no ataque e no dano, somando com Certeira', [arc.teste - comum.teste, arc.dano], [3, '1d8+5']);
  const corta = f.ataques.find((a) => a.nome === 'Corta Almas');
  igual('Corta Almas: +6 no ataque e no dano', [corta.teste - comum.teste, corta.dano], [6, '1d8+9']);
  const arco = f.ataques.find((a) => /^Arco longo/.test(a.nome));
  igual('mira telescópica e maciça no arco longo', [arco.alcance, arco.critico], ['Longo', 'x4']);
  e.equipamento.possuidos = [{ magico: 'marreta-da-tempestade' }, { magico: 'cimitarra-defensora' }];
  f = R.calcular(e);
  igual('dano elétrico extra da marreta', f.ataques.find((a) => a.nome === 'Marreta da Tempestade').notas.includes('+1d8 de eletricidade'), true);
  igual('cimitarra defensora empunhada: +2 na Defesa', f.defesa.outros, 2);
  e.equipamento.possuidos[1].emUso = false;
  igual('guardada, não dá Defesa', R.calcular(e).defesa.outros, 0);
});

caso('Armaduras superiores e mágicas (LB p. 122–124 e 278–287)', () => {
  const e = guerreiro();
  e.classe = 'cavaleiro';
  e.equipamento.possuidos = [{ ref: 'meia-armadura', melhorias: ['reforcada', 'ajustada'] }];
  let f = R.calcular(e);
  const meia = f.equipamento.itens.find((i) => i.possuido);
  igual('reforçada + ajustada: Defesa 9, penalidade –4', [meia.dados.defesa, meia.dados.penalidade], [9, -4]);
  igual('armadura pesada não soma Des', f.defesa.atributo, null);
  e.equipamento.possuidos = [{ ref: 'meia-armadura', melhorias: ['delicada', 'selada'] }];
  f = R.calcular(e);
  igual('delicada: 1 de Des na Defesa', [f.defesa.atributo, f.defesa.valorAtributo], ['des', 1]);
  igual('selada: +1 nas resistências', f.pericia('fortitude').detalhes.some((x) => x.v === 1 && /Meia armadura/.test(x.de)), true);
  igual('delicada não combina com reforçada', R.melhoriasDoItem({ ref: 'meia-armadura', melhorias: ['delicada'] }).find((m) => m.id === 'reforcada').motivo, 'não combina com Delicada');
  igual('selada só em armadura pesada', R.melhoriasDoItem({ ref: 'couro-batido', melhorias: [] }).find((m) => m.id === 'selada').motivo, 'só armadura pesada');
  e.equipamento.possuidos = [{ magico: 'cota-de-malha-elfica' }];
  f = R.calcular(e);
  igual('cota élfica: leve, Defesa 8, sem penalidade', [f.defesa.atributo, f.defesa.armadura, f.defesa.penalidade], ['des', 8, -1]);
  e.equipamento.possuidos = [{ magico: 'roupa-de-bobo' }];
  e.atributos.base.car = 2;
  f = R.calcular(e);
  igual('Roupa de Bobo: Carisma na Defesa e +5 em Acrobacia', [f.defesa.detalhes.find((x) => /Roupa de Bobo/.test(x.de)).v, f.pericia('acrobacia').outros], [2, 4]);
  e.equipamento.possuidos = [{ ref: 'meia-armadura', mortifice: 'humanoide' }, { magico: 'virtude-inquebravel' }];
  f = R.calcular(e);
  igual('Virtude Inquebrável: RD 10 para cavaleiro; a mortalha (RD 5) não soma', f.rd, 10);
});

caso('Esotéricos e itens de conjurador (LB p. 116–117 e 286)', () => {
  const e = R.estadoNovo();
  e.atributos.base = { for: 0, des: 1, con: 1, int: 3, sab: 0, car: 0 };
  e.raca = 'humano'; e.classe = 'mago';
  e.escolhas['raca:atributos'] = ['des', 'con', 'sab'];
  e.escolhas['classe:tradicao'] = 'erudita';
  let f = R.calcular(e);
  const cd0 = f.conjuracoes[0].cd;
  e.equipamento.possuidos = [{ ref: 'varinha-arcana', melhorias: ['poderoso'] }, { ref: 'orbe-cristalina' }, { ref: 'carrilhao-consagrado' }];
  f = R.calcular(e);
  igual('só o melhor esotérico vale: varinha poderosa, +2 na CD', [f.conjuracoes[0].cd - cd0, f.conjuracoes[0].limitePM, f.conjuracoes[0].esoterico.nome], [2, 1, 'Varinha arcana (poderoso)']);
  e.equipamento.possuidos = [{ ref: 'cajado-arcano', melhorias: ['canalizador'] }];
  f = R.calcular(e);
  igual('cajado canalizador: +1 na CD e +2 no limite', [f.conjuracoes[0].cd - cd0, f.conjuracoes[0].limitePM], [1, 3]);
  const pm0 = R.calcular({ ...e, equipamento: { ...e.equipamento, possuidos: [] } }).pm;
  e.equipamento.possuidos = [{ ref: 'chapeu-de-mago' }, { ref: 'colar-de-cristal' }];
  igual('chapéu de mago e colar de cristal: +1 PM (não acumulam)', R.calcular(e).pm - pm0, 1);
  e.nivel = 9;
  e.equipamento.possuidos = [{ magico: 'robe-do-arquimago' }];
  f = R.calcular(e);
  igual('Robe do Arquimago no 9º nível (exemplo do livro): +8 Defesa, +4 resistências', [f.defesa.outros, f.pericia('vontade').detalhes.find((x) => x.de === 'Robe do Arquimago').v], [8, 4]);
});

caso('Itens já possuídos: valor e desconto no dinheiro', () => {
  const e = guerreiro();
  e.nivel = 5;
  e.equipamento.possuidos = [{ ref: 'espada-longa', melhorias: ['certeira'], pagar: true }];
  let f = R.calcular(e);
  igual('desconta 315 PP dos 2.000 do 5º nível', f.equipamento.dinheiro, 2000 - 315);
  e.equipamento.possuidos = [{ ref: 'varinha-arcana', arcanium: { magia: 'banimento' } }, { magico: 'cinto-do-gigante', pagar: true }];
  f = R.calcular(e);
  const vara = f.equipamento.itens.find((i) => i.ref === 'varinha-arcana');
  igual('Arcanium com magia de 3º círculo: +60.000 PP', vara.valor, 100 + 300 * 0 + 60000);
  igual('item mágico nunca sai do dinheiro (não tem preço fixo)', f.equipamento.dinheiro, 2000);
  igual('faixa de valor do item médio', f.equipamento.itens.find((i) => i.magico).valorTexto, 'item médio: 10.000 a 30.000 PP');
});

// ---------- CD e custo de cada magia ----------
const magia = (f, id) => f.magias.find((m) => m.id === id);

caso('Santo Otto: Car na CD das magias de Vontade (LB p. 44)', () => {
  const e = R.estadoNovo();
  e.atributos.base = { for: 0, des: 1, con: 1, int: 0, sab: 3, car: 2 }; // 1+1+4+2 = 8
  e.raca = 'humano'; e.classe = 'clerigo'; e.origem = 'acolito';
  e.escolhas['raca:atributos'] = ['for', 'des', 'con'];
  e.escolhas['classe:santo'] = 'santo-otto';
  e.magias = ['comando', 'bencao'];
  let f = R.calcular(e);
  igual('CD da classe: 10 + Sab 3', f.conjuracoes[0].cd, 13);
  igual('Comando (Vontade anula): 13 + Car 2', magia(f, 'comando').cd, 15);
  igual('Bênção (sem resistência): 13', magia(f, 'bencao').cd, 13);
  igual('a nota diz de onde vem', magia(f, 'comando').ajustes[0], '+2 Car na CD (Santo Otto, resistência de Vontade)');
  // clérigo 1 / bardo 1: a magia de bardo já usa Car, que não soma duas vezes (LB p. 183)
  e.nivel = 2;
  e.classeNoNivel = { 2: 'bardo' };
  e.magiasDe = { bardo: ['enfeiticar'] };
  f = R.calcular(e);
  igual('clérigo: 10 + 1 + Sab 3 + Car 2', magia(f, 'comando').cd, 16);
  igual('bardo: 10 + 1 + Car 2, sem Car de novo', magia(f, 'enfeiticar').cd, 13);
});

caso('Reduções de custo: Santa Crysnia e Foco em Magia (LB p. 44, 93 e 183)', () => {
  const e = R.estadoNovo();
  e.nivel = 5;
  e.atributos.base = { for: 0, des: 1, con: 1, int: 0, sab: 3, car: 2 };
  e.raca = 'humano'; e.classe = 'clerigo'; e.origem = 'acolito';
  e.escolhas['raca:atributos'] = ['for', 'des', 'con'];
  e.escolhas['classe:santo'] = 'santa-crysnia';
  e.magias = ['escudo-da-fe', 'dissipar-magia', 'oracao'];
  let f = R.calcular(e);
  igual('abjuração de 2º círculo: 3 – 1', magia(f, 'dissipar-magia').custo, 2);
  igual('encantamento de 2º círculo: sem redução', magia(f, 'oracao').custo, 3);
  igual('1º círculo continua 1 PM', magia(f, 'escudo-da-fe').custo, 1);
  igual('a nota do 1º círculo fala dos aprimoramentos', /só ao usar aprimoramentos/.test(magia(f, 'escudo-da-fe').ajustes[0]), true);
  e.escolhas[R.chaveVaga(2)] = { fonte: 'geral', id: 'foco-em-magia', param: 'dissipar-magia' };
  f = R.calcular(e);
  igual('Foco em Magia acumula com a do santo: 3 – 1 – 1', magia(f, 'dissipar-magia').custo, 1);
  e.escolhas[R.chaveVaga(2)] = { fonte: 'geral', id: 'foco-em-magia', param: 'oracao' };
  f = R.calcular(e);
  igual('Foco em Magia sozinho: 3 – 1', magia(f, 'oracao').custo, 2);
});

caso('Druida no 20º nível: Força da Natureza (LB p. 46)', () => {
  const e = R.estadoNovo();
  e.nivel = 20;
  e.atributos.base = { for: 0, des: 1, con: 1, int: 0, sab: 3, car: 2 };
  e.raca = 'humano'; e.classe = 'druida'; e.origem = 'acolito';
  e.escolhas['raca:atributos'] = ['for', 'des', 'con'];
  const um = D.listas.druida.circulos[1][0];
  e.magias = ['chuva-acida', um];
  const f = R.calcular(e);
  igual('CD: 10 + 10 + Sab 3 + 2', f.conjuracoes[0].cd, 25);
  igual('a conta mostra a Força da Natureza', f.conjuracoes[0].cdDet.some((x) => x.de === 'Força da Natureza' && x.v === 2), true);
  igual('3º círculo: 6 – 2', magia(f, 'chuva-acida').custo, 4);
  igual('1º círculo: nunca abaixo de 1', magia(f, um).custo, 1);
});

caso('Magia Ilimitada: o exemplo do livro (LB p. 93)', () => {
  const e = R.estadoNovo();
  e.nivel = 5;
  e.atributos.base = { for: 0, des: 1, con: 1, int: 3, sab: 0, car: 0 };
  e.raca = 'humano'; e.classe = 'mago'; e.origem = 'estudioso';
  e.escolhas['raca:atributos'] = ['int', 'des', 'con'];
  e.escolhas['classe:tradicao'] = 'erudita';
  let f = R.calcular(e);
  igual('sem o poder: o nível', f.conjuracoes[0].limitePM, 5);
  e.escolhas[R.chaveVaga(2)] = { fonte: 'geral', id: 'magia-ilimitada' };
  f = R.calcular(e);
  igual('mago de 5º nível com Int 4: até 9 PM', f.conjuracoes[0].limitePM, 9);
});

caso('Fortalecimento Arcano vale também nas magias concedidas (LB p. 54 e 69)', () => {
  const e = R.estadoNovo();
  e.nivel = 5;
  e.atributos.base = { for: 0, des: 1, con: 1, int: 3, sab: 0, car: 0 };
  e.raca = 'humano'; e.classe = 'mago'; e.origem = 'receptaculo';
  e.escolhas['raca:atributos'] = ['int', 'des', 'car'];
  e.escolhas['classe:tradicao'] = 'erudita';
  e.escolhas['origem:magia'] = { id: 'enfeiticar', atr: 'car' };
  let f = R.calcular(e);
  igual('Receptáculo sem o poder: 10 + 2 + Car 1', magia(f, 'enfeiticar').cd, 13);
  e.escolhas[R.chaveVaga(5)] = { fonte: 'classe', id: 'fortalecimento-arcano' };
  f = R.calcular(e);
  igual('magia de classe: 10 + 2 + Int 4 + 1', f.conjuracoes[0].cd, 17);
  igual('magia concedida também +1', magia(f, 'enfeiticar').cd, 14);
});

caso('Totem Espiritual: a magia do animal (LB p. 28)', () => {
  const e = R.estadoNovo();
  e.nivel = 4;
  e.atributos.base = { for: 3, des: 1, con: 2, int: 0, sab: 1, car: -1 }; // 4+1+2+1–1 = 7
  e.raca = 'humano'; e.classe = 'barbaro'; e.origem = 'acolito';
  e.escolhas['raca:atributos'] = ['for', 'con', 'sab'];
  e.escolhas[R.chaveVaga(4)] = { fonte: 'classe', id: 'totem-espiritual', param: 'lobo' };
  let f = R.calcular(e);
  const m = magia(f, 'concentracao-de-combate');
  igual('Lobo: Concentração de Combate', !!m, true);
  igual('atributo-chave Sab, CD 10 + 2 + Sab 2', m && [m.atributo, m.cd], ['sab', 14]);
  e.escolhas[R.chaveVaga(4)] = { fonte: 'classe', id: 'totem-espiritual', param: 'tartaruga' };
  f = R.calcular(e);
  igual('Tartaruga: Armadura Mágica (o livro diz Armadura Arcana)', !!magia(f, 'armadura-magica'), true);
  igual('sem animal ainda: nenhuma magia', (() => { e.escolhas[R.chaveVaga(4)] = { fonte: 'classe', id: 'totem-espiritual' }; return R.calcular(e).magias.length; })(), 0);
});

caso('Inventário Organizado: Int no limite de carga e meio espaço vira 1/4 (LB p. 90)', () => {
  const e = R.estadoNovo();
  e.nivel = 2;
  e.atributos.base = { for: 2, des: 1, con: 1, int: 1, sab: 0, car: 0 };
  e.raca = 'humano'; e.classe = 'soldado'; e.origem = 'acolito';
  e.escolhas['raca:atributos'] = ['for', 'con', 'sab'];
  e.equipamento = { ...e.equipamento, armaSimples: 'adaga', armaMarcial: 'espada-longa', armadura: null, dinheiroInicial: 500 };
  const semPoder = R.calcular(e);
  igual('sem o poder: 10 + 2 × For 3', semPoder.limiteCarga, 16);
  // enche a mochila até 1 espaço acima do limite, com item inteiro
  e.equipamento.extras = [{ nome: 'Baú de pedras', espacos: 17 - semPoder.carga }];
  let f = R.calcular(e);
  igual('carga 17 de 16: sobrecarregado', [f.carga, f.sobrecarregado], [17, true]);
  e.escolhas[R.chaveVaga(2)] = { fonte: 'geral', id: 'inventario-organizado' };
  f = R.calcular(e);
  igual('com o poder: limite 10 + 6 + Int 1', f.limiteCarga, 17);
  igual('não está mais sobrecarregado', [f.carga <= 17, f.sobrecarregado], [true, false]);
  igual('nenhum aviso de sobrecarga', f.avisos.some((a) => /Sobrecarregado/.test(a)), false);
  igual('a conta do limite cita o poder', f.limiteCargaDet.some((x) => /Inventário Organizado/.test(x.de) && x.v === 1), true);
  const antes = f.carga;
  e.equipamento.compras = [{ ref: 'racao-de-viagem-por-dia', qtd: 4 }];
  f = R.calcular(e);
  const racao = f.equipamento.itens.find((i) => i.ref === 'racao-de-viagem-por-dia');
  igual('4 rações de meio espaço ocupam 1 espaço', racao.espacos, 1);
  igual('as 4 rações somam 1 à carga', f.carga - antes, 1);
  e.escolhas[R.chaveVaga(2)] = { fonte: 'geral', id: 'esquiva' };
  igual('sem o poder, as rações voltam a 2 espaços', R.calcular(e).equipamento.itens.find((i) => i.ref === 'racao-de-viagem-por-dia').espacos, 2);
});

caso('Costas Largas: +5 de carga e +1 item vestido (LB p. 90)', () => {
  const e = guerreiro();
  e.nivel = 2;
  let f = R.calcular(e);
  const [carga0, vest0] = [f.limiteCarga, f.limiteVestidos];
  e.escolhas[R.chaveVaga(2)] = { fonte: 'geral', id: 'costas-largas' };
  f = R.calcular(e);
  igual('limite de carga +5', f.limiteCarga - carga0, 5);
  igual('itens vestidos 4 → 5', [vest0, f.limiteVestidos], [4, 5]);
});

caso('Poderes de estilo de arma e Precisão Letal nos ataques (LB p. 85–89)', () => {
  const e = R.estadoNovo();
  e.nivel = 10;
  e.atributos.base = { for: 2, des: 2, con: 1, int: 1, sab: 0, car: 0 };
  e.raca = 'humano'; e.classe = 'soldado'; e.origem = 'acolito';
  e.escolhas['raca:atributos'] = ['for', 'des', 'con'];
  e.escolhas['classe:ou0'] = 'luta';
  e.escolhas['classe:pericias'] = ['pontaria', 'iniciativa'];
  e.equipamento = { ...e.equipamento, armaSimples: 'adaga', armaMarcial: 'montante', armadura: null, dinheiroInicial: 100000, compras: [{ ref: 'arco-curto', qtd: 1 }, { ref: 'pique', qtd: 1 }, { ref: 'azagaia', qtd: 1 }] };
  const f0 = R.calcular(e);
  [[2, 'estilo-de-disparo'], [3, 'estilo-de-duas-maos'], [4, 'estilo-de-arma-longa'], [5, 'estilo-de-arremesso'], [6, 'saque-rapido'], [8, 'estilo-de-uma-arma'], [9, 'ataque-preciso'], [10, 'precisao-letal']]
    .forEach(([n, id]) => { e.escolhas[R.chaveVaga(n)] = { fonte: 'geral', id }; });
  const f = R.calcular(e);
  igual('nenhum pré-requisito falhou', f.avisos.filter((a) => /pré-requisito/.test(a)), []);
  const at = (ff, nome) => ff.ataques.find((a) => a.nome === nome);
  const bonusDano = (a) => Number((/[+–-]\d+$/.exec(a.dano) || ['0'])[0].replace('–', '-'));
  const delta = (nome) => [at(f, nome).teste - at(f0, nome).teste, bonusDano(at(f, nome)) - bonusDano(at(f0, nome))];
  igual('arco curto: Estilo de Disparo soma Des 3 no dano', delta('Arco curto'), [0, 3]);
  igual('montante: Estilo de Duas Mãos +5 no dano', delta('Montante'), [0, 5]);
  igual('pique: arma longa +2 no ataque e duas mãos +5 no dano', delta('Pique'), [2, 5]);
  igual('azagaia: +2 no dano e, com Saque Rápido, +2 no ataque', delta('Azagaia'), [2, 2]);
  igual('adaga: o bônus de arremesso fica em nota (só quando arremessada)', [delta('Adaga'), at(f, 'Adaga').notas.some((n) => /arremessada: \+2 no ataque e \+2 no dano/.test(n))], [[0, 0], true]);
  igual('adaga: Estilo de Uma Arma e Ataque Preciso como nota', ['Estilo de Uma Arma', 'Ataque Preciso'].every((p) => at(f, 'Adaga').notas.some((n) => n.startsWith(p + ':'))), true);
  igual('montante (duas mãos) não recebe a nota de uma arma', at(f, 'Montante').notas.some((n) => /Estilo de Uma Arma/.test(n)), false);
  igual('Precisão Letal: margem +1 em todas (adaga 19 → 18)', [at(f0, 'Adaga').critico, at(f, 'Adaga').critico], ['19', '18']);
});

caso('Presas Afiadas: margem +2 nas armas naturais (LB p. 48)', () => {
  const e = R.estadoNovo();
  e.nivel = 2;
  e.atributos.base = { for: 1, des: 1, con: 1, int: 0, sab: 3, car: 0 };
  e.raca = 'aberrante'; e.classe = 'druida'; e.origem = 'acolito';
  e.escolhas['raca.mutacoes:mutacoes'] = ['ascetico', 'couro-rochoso', 'mordida', 'veloz'];
  e.equipamento = { ...e.equipamento, armaSimples: 'clava', dinheiroInicial: 10 };
  e.escolhas[R.chaveVaga(2)] = { fonte: 'classe', id: 'presas-afiadas' };
  const f = R.calcular(e);
  const mordida = f.ataques.find((a) => a.nome === 'Mordida');
  igual('Mordida x2 vira 18/x2', mordida && mordida.critico, '18');
  igual('a clava não muda', f.ataques.find((a) => a.nome === 'Clava').critico, 'x2');
});

caso('Amnésico: proficiências do passado concedidas pelo mestre (opcional, LB p. 64)', () => {
  const e = R.estadoNovo();
  e.atributos.base = { for: 2, des: 1, con: 2, int: 0, sab: 1, car: 0 };
  e.raca = 'humano'; e.classe = 'ladino'; e.origem = 'amnesico';
  e.escolhas['raca:atributos'] = ['for', 'con', 'sab'];
  e.escolhas['origem:pericias'] = ['atletismo', 'fortitude'];
  e.equipamento = { ...e.equipamento, armaSimples: 'adaga', armadura: 'couro-batido', dinheiroInicial: 1000, compras: [{ ref: 'martelo-de-batalha', qtd: 1 }, { ref: 'brunea', qtd: 1 }] };
  const f0 = R.calcular(e);
  igual('sem marcar nada: não é pendência', f0.pendencias.some((p) => /Proficiências do passado/.test(p.texto)), false);
  igual('sem marcar nada: martelo com –5', f0.ataques.find((a) => a.nome === 'Martelo de batalha').notas.includes('não proficiente –5'), true);
  e.escolhas['origem:proficiencias'] = ['pesada', 'martelo-de-batalha'];
  e.equipamento.armadura = 'brunea';
  e.equipamento.compras = [{ ref: 'martelo-de-batalha', qtd: 1 }];
  const f = R.calcular(e);
  igual('proficiências na ficha', ['pesada', 'martelo-de-batalha'].every((p) => f.prof.has(p)), true);
  igual('lista legível', f.proficiencias.filter((p) => /pesadas|Martelo/.test(p)), ['Armaduras pesadas', 'Martelo de batalha']);
  igual('martelo sem –5', f.ataques.find((a) => a.nome === 'Martelo de batalha').notas.includes('não proficiente –5'), false);
  igual('martelo longo continua sem proficiência', R.calcular({ ...e, equipamento: { ...e.equipamento, compras: [{ ref: 'martelo-longo', qtd: 1 }] } }).ataques.find((a) => a.nome === 'Martelo longo').notas.includes('não proficiente –5'), true);
  igual('brunea sem aviso de proficiência', f.avisos.some((a) => /não é proficiente com armaduras pesadas/.test(a)), false);
  igual('brunea: Luta sem a penalidade de não proficiente', f.pericias.find((p) => p.id === 'luta').detalhes.some((x) => /sem proficiência/.test(x.de)), false);
  igual('pré-requisito "proficiência com armaduras pesadas" cumprido', R.avaliarPreRequisito('proficiência com armaduras pesadas', f.contextoNoNivel(1)).ok, true);
  e.escolhas['origem:proficiencias'] = ['marcial'];
  const f2 = R.calcular(e);
  igual('grupo de armas marciais também vale', [f2.prof.has('marcial'), f2.ataques.find((a) => a.nome === 'Martelo de batalha').notas.includes('não proficiente –5')], [true, false]);
});

caso('Especialista: as perícias escolhidas aparecem na habilidade (LB p. 50)', () => {
  const e = R.estadoNovo();
  e.atributos.base = { for: 0, des: 3, con: 1, int: 2, sab: 0, car: 0 };
  e.raca = 'humano'; e.classe = 'ladino'; e.origem = 'rato';
  e.escolhas['raca:atributos'] = ['des', 'con', 'sab'];
  e.escolhas['classe:pericias'] = ['acrobacia', 'atletismo', 'enganacao', 'iniciativa', 'intuicao', 'investigacao', 'percepcao', 'pontaria'];
  e.escolhas['classe:especialista'] = ['furtividade', 'percepcao'];
  let f = R.calcular(e);
  const hab = () => f.habilidades.find((h) => h.habId === 'especialista');
  igual('lista na ficha', f.especialistas, ['furtividade', 'percepcao']);
  igual('resumo da habilidade com as perícias', hab().resumo, '1 PM: dobra o treino numa perícia escolhida (Furtividade, Percepção)');
  igual('sem pendência de Especialista', f.pendencias.some((p) => /Especialista/.test(p.texto)), false);
  e.escolhas['classe:pericias'] = ['acrobacia', 'atletismo', 'enganacao', 'iniciativa', 'intuicao', 'investigacao', 'luta', 'pontaria'];
  f = R.calcular(e);
  igual('perícia que deixou de ser treinada sai da lista', f.especialistas, ['furtividade']);
  igual('... com aviso', f.avisos.some((a) => /Especialista: Percepção não é mais treinada/.test(a)), true);
  igual('... e volta a ser pendência', f.pendencias.some((p) => /Especialista/.test(p.texto)), true);
  e.escolhas['classe:especialista'] = ['furtividade', 'acrobacia', 'intuicao'];
  f = R.calcular(e);
  igual('mais escolhas que a Int: fica só a quantidade da Int', f.especialistas, ['furtividade', 'acrobacia']);
  igual('... com aviso de quem ficou de fora', f.avisos.some((a) => /Especialista: com Inteligência 2 .*Intuição ficou de fora/.test(a)), true);
  e.classe = 'soldado';
  f = R.calcular(e);
  igual('sem a habilidade (outra classe), nenhuma perícia marcada', f.especialistas, []);
});

caso('Formas de ataque: Lila, ladina 4 com martelo, Ataque Poderoso e Arma Mágica (LB p. 50, 85, 140)', () => {
  const e = R.estadoNovo();
  e.nivel = 4;
  e.atributos.base = { for: 2, des: -1, con: 3, int: 4, sab: -1, car: -1 };
  e.raca = 'humano'; e.classe = 'ladino'; e.origem = 'amnesico';
  e.escolhas['raca:atributos'] = ['int', 'con', 'for'];
  e.escolhas['origem:proficiencias'] = ['martelo-de-batalha', 'pesada'];
  e.escolhas['classe:pericias'] = ['luta', 'iniciativa', 'furtividade', 'atletismo', 'cavalgar', 'investigacao', 'conhecimento', 'oficio:alquimista'];
  e.escolhas['raca.versatil:versatil'] = { pericias: ['oficio:artesão'], troca: true, poder: { id: 'ataque-poderoso' } };
  e.escolhas[R.chaveVaga(2)] = { id: 'rolamento-defensivo', fonte: 'classe' };
  e.escolhas[R.chaveVaga(3)] = { id: 'emboscar', fonte: 'classe' };
  e.escolhas[R.chaveVaga(4)] = { id: 'truque-magico', fonte: 'classe', param: 'arma-magica' };
  e.equipamento = { ...e.equipamento, armadura: 'brunea', origem: { 0: { ref: 'martelo-de-batalha' } } };
  let f = R.calcular(e);
  const at = f.ataques[0];
  const v = (id) => at.formas.find((x) => x.formaId === id);
  const linha = (x) => [x.testeTexto, x.dano, x.critico, x.custo];
  igual('ataque normal', linha(at).slice(0, 3), ['+7', '1d8+3', 'x3']);
  igual('Ataque Poderoso: –2 no ataque, +5 no dano', linha(v('ataque-poderoso')), ['+5', '1d8+8', 'x3', '']);
  igual('Ataque Furtivo 2d6 no 4º nível', linha(v('ataque-furtivo')), ['+7', '1d8+3+2d6', 'x3', '']);
  igual('Ataque Furtivo flanqueando: +2 do flanco', linha(v('ataque-furtivo-flanco')), ['+9', '1d8+3+2d6', 'x3', '']);
  igual('Arma Mágica: +1 e Int (5) no lugar de For (3) no ataque', linha(v('arma-magica')), ['+10', '1d8+4', 'x3', '1 PM']);
  igual('Arma Mágica +1d6 elemental custa 3 PM', linha(v('arma-magica-elemental')), ['+10', '1d8+4+1d6', 'x3', '3 PM']);
  igual('sem Arma Mágica reforçada: só lança 1º círculo', !!v('arma-magica-forte'), false);
  igual('Emboscar vira nota de ataque extra', f.acoesExtras.map((x) => x.id), ['emboscar']);
  igual('padrão da ficha: arma e depois variações', f.ataquesNaFicha.map((x) => x.nomeLinha), ['Martelo de batalha', 'Martelo de batalha + Ataque Poderoso', 'Martelo de batalha + Ataque Furtivo', 'Martelo de batalha + Ataque Furtivo flanqueando']);
  // ataque montado: Arma Mágica + Ataque Poderoso + Furtivo flanqueando
  e.ataquesManuais = [{ id: 'x', modo: 'arma', arma: at.chave, formas: ['arma-magica', 'ataque-poderoso', 'ataque-furtivo-flanco'], ataque: 0, dano: '', margem: 0, pm: 0 }];
  f = R.calcular(e);
  const m = f.ataquesManuais[0];
  igual('montado: 7 + 1 + 2 (Int) – 2 + 2 = +10; 1d8 + 3 + 1 + 5 + 2d6', linha(m), ['+10', '1d8+9+2d6', 'x3', '1 PM']);
  igual('montado: nome automático', m.nome, 'Martelo de batalha + Arma Mágica + Ataque Poderoso + Ataque Furtivo flanqueando');
  igual('montado entra na ficha logo depois da arma', f.ataquesNaFicha[1].chave, 'manual.x');
  // magias não somam entre si (LB p. 183); Oração diz que acumula
  e.ataquesManuais = [{ id: 'y', modo: 'arma', arma: at.chave, formas: ['arma-magica', 'bencao-aliado'] }, { id: 'z', modo: 'arma', arma: at.chave, formas: ['arma-magica', 'oracao-aliado'] }];
  f = R.calcular(e);
  igual('Arma Mágica + Bênção: vale só o maior +1', linha(f.ataquesManuais[0]).slice(0, 2), ['+10', '1d8+4']);
  igual('Arma Mágica + Oração: Oração acumula (+2)', linha(f.ataquesManuais[1]).slice(0, 2), ['+12', '1d8+6']);
  // versões da mesma forma não se combinam; ajustes digitados
  e.ataquesManuais = [{ id: 'w', modo: 'arma', arma: at.chave, formas: ['arma-magica', 'arma-magica-elemental'], ataque: 1, dano: '+1d4+2', margem: 1 }];
  f = R.calcular(e);
  igual('duas versões de Arma Mágica: só a primeira; ajustes somam', linha(f.ataquesManuais[0]), ['+11', '1d8+6+1d4', '19/x3', '1 PM']);
  // ataque escrito à mão e escolha manual das linhas da ficha
  e.ataquesManuais = [{ id: 'l', modo: 'livre', nome: 'Chute', livre: { teste: '+5', dano: '1d3+3', critico: 'x2', tipo: 'Impacto' } }];
  e.ataquesNaFicha = ['manual.l', at.chave + '|arma-magica'];
  f = R.calcular(e);
  igual('escrito à mão', linha(f.ataquesManuais[0]).slice(0, 3), ['+5', '1d3+3', 'x2']);
  igual('ficha segue a ordem da lista, só o que foi marcado', f.ataquesNaFicha.map((x) => x.chave), [at.chave + '|arma-magica', 'manual.l']);
});

caso('Formas de ataque: bárbaro com montante, Fúria, Golpe Poderoso e investida (LB p. 27–28)', () => {
  const e = R.estadoNovo();
  e.nivel = 6;
  e.atributos.base = { for: 3, des: 1, con: 2, int: 0, sab: 1, car: -1 };
  e.raca = 'anao'; e.classe = 'barbaro'; e.origem = 'acolito';
  e.escolhas['classe:pericias'] = ['atletismo', 'intimidacao', 'percepcao', 'sobrevivencia'];
  e.escolhas[R.chaveVaga(2)] = { id: 'golpe-poderoso', fonte: 'classe' };
  e.escolhas[R.chaveVaga(3)] = { id: 'investida-imprudente', fonte: 'classe' };
  e.equipamento = { ...e.equipamento, armaSimples: 'lanca', armaMarcial: 'montante', armadura: 'couro-batido' };
  let f = R.calcular(e);
  const at = f.ataques.find((a) => a.nome === 'Montante');
  const v = (id) => at.formas.find((x) => x.formaId === id);
  const bonus = (d) => Number((/[+–-]\d+(?=$|\+\d+d)/.exec(d) || ['0'])[0]);
  igual('Golpe Poderoso: um dado a mais do mesmo tipo (2d6 → 3d6), 1 PM', [v('golpe-poderoso').dano.startsWith('3d6'), v('golpe-poderoso').custo], [true, '1 PM']);
  igual('Fúria no 6º nível: +3 com 3 PM', [v('furia').teste - at.teste, bonus(v('furia').dano) - bonus(at.dano), v('furia').custo], [3, 3, '3 PM']);
  igual('Investida Imprudente: +2 da investida e +1d12', [v('investida-imprudente').teste - at.teste, v('investida-imprudente').dano.endsWith('+1d12')], [2, true]);
  igual('lança arremessável não recebe Golpe Poderoso? recebe: é corpo a corpo', !!f.ataques.find((a) => a.nome === 'Lança').formas.find((x) => x.formaId === 'golpe-poderoso'), true);
  e.ataquesManuais = [{ id: 'i', modo: 'arma', arma: at.chave, formas: ['investida-imprudente', 'investida', 'furia', 'golpe-poderoso'] }];
  f = R.calcular(e);
  const m = f.ataquesManuais[0];
  igual('investida marcada duas vezes conta +2 uma vez só', m.teste - at.teste, 2 + 3);
  igual('Golpe Poderoso + Fúria + Imprudente: 3d6 + bônus + 1d12; 4 PM', [m.dano.startsWith('3d6+'), m.dano.endsWith('+1d12'), m.custo], [true, true, '4 PM']);
});

caso('Passos de dano (Tabela 3-3, LB p. 99) e dano extra digitado', () => {
  igual('1d8 → 1d10 → 1d12 → 3d6', [R.passoDano('1d8', 1), R.passoDano('1d8', 2), R.passoDano('1d8', 3)], ['1d10', '1d12', '3d6']);
  igual('2d6 → 3d6; 2d8 → 3d8 → 4d8', [R.passoDano('2d6', 1), R.passoDano('2d8', 1), R.passoDano('2d8', 2)], ['3d6', '3d8', '4d8']);
});

// ---------- correções conferidas contra o livro (revisão de 12/12) ----------
const montar = (raca, classe, nivel, base, extra) => {
  const e = R.estadoNovo();
  e.nivel = nivel; e.raca = raca; e.classe = classe; e.origem = 'acolito';
  e.atributos.base = { for: 0, des: 0, con: 0, int: 0, sab: 0, car: 0, ...base };
  if (extra) extra(e);
  return e;
};
const vaga = (e, k, id, fonte, param) => { e.escolhas[R.chaveVaga(k)] = { id, fonte, ...(param ? { param } : {}) }; };
const pericia = (f, id) => f.pericias.find((p) => p.id === id);

caso('Gigante: tamanho Grande dá –2 em Furtividade (Tabela 1-17, LB p. 71)', () => {
  const f = R.calcular(montar('gigante', 'barbaro', 1, {}));
  igual('Furtividade com Grandão –2', pericia(f, 'furtividade').detalhes.some((d) => /Grandão/.test(d.de) && d.v === -2), true);
});

caso('Bucaneiro/nobre: Carisma não soma duas vezes na Defesa (LB p. 183)', () => {
  const e = montar('elfo', 'bucaneiro', 2, { car: 4 }, (e) => { e.classeNoNivel = { 2: 'nobre' }; });
  const f = R.calcular(e);
  igual('usa Car pela Autoconfiança e não soma a Insolência', [f.defesa.atributo, f.defesa.detalhes.some((d) => /Insolência/.test(d.de))], ['car', false]);
  igual('Defesa = 10 + Car 4 (sem armadura)', f.defesa.total, 14);
  const so = R.calcular(montar('elfo', 'bucaneiro', 2, { car: 4 }));
  igual('só bucaneiro: Des + Insolência limitada pelo nível', [so.defesa.atributo, so.defesa.outros], ['des', 2]);
});

caso('Encouraçado sobe +2 por poder que o exige (LB p. 87); Solidez soma o escudo nas resistências (LB p. 62)', () => {
  const e = montar('anao', 'cavaleiro', 6, { for: 3, con: 2 }, (e) => {
    vaga(e, 2, 'encouracado', 'geral'); vaga(e, 6, 'inexpugnavel', 'geral');
    e.equipamento.possuidos = [{ ref: 'brunea', melhorias: [], emUso: true }];
  });
  const f = R.calcular(e);
  igual('Encouraçado com Inexpugnável: +4', f.defesa.detalhes.find((d) => /Encouraçado/.test(d.de)).v, 4);
  const s = montar('anao', 'soldado', 2, { for: 3 }, (e) => { vaga(e, 2, 'solidez', 'classe'); e.equipamento.possuidos = [{ ref: 'escudo-pesado', melhorias: [], emUso: true }]; });
  const fs = R.calcular(s);
  const esc = fs.defesa.escudo;
  igual('Solidez: o bônus do escudo em uso (+' + esc + ') em Reflexos, Fortitude e Vontade', ['reflexos', 'fortitude', 'vontade'].map((p) => (pericia(fs, p).detalhes.find((d) => /Solidez/.test(d.de)) || {}).v), [esc, esc, esc]);
  igual('... e o escudo vale alguma coisa', esc > 0, true);
});

caso('Mestre em Arma (+1 passo), Equipamento Padrão (dobra) e PM com Sab uma vez só (LB p. 62, 37, 183)', () => {
  const e = montar('anao', 'soldado', 12, { for: 3, con: 2 }, (e) => {
    e.equipamento.armaMarcial = 'espada-longa'; e.equipamento.armaSimples = 'adaga'; e.equipamento.armadura = 'couro-batido';
    vaga(e, 2, 'especializacao-em-arma', 'classe', 'espada-longa'); vaga(e, 12, 'mestre-em-arma', 'classe', 'espada-longa');
  });
  let f = R.calcular(e);
  const espada = () => f.ataques.find((a) => a.nome === 'Espada longa');
  igual('espada longa 1d8 → 1d10, +For 3 +2 de Especialização', espada().dano, '1d10+5');
  vaga(e, 3, 'especialista-em-armadura', 'classe', 'couro-batido'); vaga(e, 4, 'equipamento-padrao', 'classe');
  f = R.calcular(e);
  igual('Equipamento Padrão: Especialização +4 no dano', espada().dano, '1d10+7');
  igual('... e Especialista em Armadura +2 na Defesa', f.defesa.detalhes.filter((d) => /Especialista em Armadura/.test(d.de)).map((d) => d.v), [2]);
  const dr = montar('elfo', 'druida', 4, { sab: 3 }, (e) => { e.classeNoNivel = { 2: 'cacador', 3: 'cacador', 4: 'cacador' }; vaga(e, 4, 'elo-com-a-natureza', 'classe'); });
  const fd = R.calcular(dr);
  igual('druida/caçador com Elo com a Natureza: Sab entra uma vez nos PM', fd.pmDet ? fd.pmDet.filter((x) => /Sab/.test(x.de)).length : null, 1);
});

caso('Armas de arremesso: Acuidade (Des no dano) e Arremesso Potente (For no ataque), LB p. 84', () => {
  const a = R.calcular(montar('humano', 'ladino', 2, { des: 3 }, (e) => { e.equipamento.armaSimples = 'azagaia'; vaga(e, 2, 'acuidade-com-arma', 'geral'); }));
  igual('azagaia com Acuidade: Des 3 no dano', a.ataques.find((x) => x.nome === 'Azagaia').dano, '1d6+3');
  const p = R.calcular(montar('anao', 'soldado', 2, { for: 4, des: 0 }, (e) => { e.equipamento.armaSimples = 'azagaia'; vaga(e, 2, 'arremesso-potente', 'geral'); }));
  const sem = R.calcular(montar('anao', 'soldado', 2, { for: 4, des: 0 }, (e) => { e.equipamento.armaSimples = 'azagaia'; }));
  igual('Arremesso Potente: ataque com For 4 em vez de Des 0', p.ataques.find((x) => x.nome === 'Azagaia').teste - sem.ataques.find((x) => x.nome === 'Azagaia').teste, 4);
});

caso('Formas de ataque com os poderes que as mudam (LB p. 28, 37, 39, 62, 140, 142)', () => {
  const forma = (f, arma, id) => { const at = f.ataques.find((a) => a.nome === arma); return at && at.formas.find((x) => x.formaId === id); };
  const b = R.calcular(montar('anao', 'barbaro', 2, { for: 3 }, (e) => { e.equipamento.armaSimples = 'azagaia'; vaga(e, 2, 'furia-do-deserto', 'classe'); }));
  igual('Fúria do Deserto: Fúria também na azagaia', !!forma(b, 'Azagaia', 'furia'), true);
  const c = R.calcular(montar('humano', 'cacador', 12, { des: 3 }, (e) => { e.equipamento.armaSimples = 'lanca'; vaga(e, 6, 'escaramuca', 'classe'); vaga(e, 12, 'escaramuca-superior', 'classe'); vaga(e, 2, 'ponto-fraco', 'classe'); }));
  igual('Escaramuça Superior: +1d12', forma(c, 'Lança', 'escaramuca').dano.endsWith('+1d12'), true);
  igual('Ponto Fraco: Marca da Presa com margem +2', forma(c, 'Lança', 'marca-da-presa').critico !== c.ataques.find((a) => a.nome === 'Lança').critico, true);
  const s = R.calcular(montar('anao', 'soldado', 5, { for: 3 }, (e) => { e.equipamento.armaSimples = 'lanca'; vaga(e, 5, 'disciplina-superior', 'classe'); }));
  igual('Disciplina Superior: Ataque Disciplinado em d8 (2d8 no 5º nível)', forma(s, 'Lança', 'ataque-disciplinado').dano.endsWith('+2d8'), true);
  const cav = R.calcular(montar('humano', 'cavaleiro', 2, { for: 3 }, (e) => { e.equipamento.armaSimples = 'lanca'; }));
  const lanca = cav.ataques.find((a) => a.nome === 'Lança');
  igual('Código de Honra: cavaleiro sem a situação Flanqueando', cav.formasParaMontar(lanca.chave).some((x) => x.id === 'flanqueando'), false);
});

caso('Tradições: Erudita +1 magia por círculo; servo abissal só com Segredo Aprimorado (LB p. 54–55)', () => {
  const e = montar('humano', 'mago', 9, { int: 4 }, (e) => { e.escolhas['classe:tradicao'] = 'erudita'; });
  igual('Erudita no 9º nível (3º círculo): 3 + 8 níveis + 3', R.calcular(e).qtdMagias, 14);
  const ab = montar('humano', 'mago', 5, { int: 4 }, (e) => { e.escolhas['classe:tradicao'] = 'abissal'; });
  const lista = R.listaDeMagiasDaClasse(ab, D.classesPorId.mago, 2);
  ab.magias = [lista.porCirculo[2][0]];
  const custo = () => R.calcular(ab).magias.find((m) => m.id === ab.magias[0]).custo;
  igual('sem o poder: 2º círculo custa 3 PM', custo(), 3);
  vaga(ab, 5, 'segredo-aprimorado', 'classe');
  igual('com Segredo Aprimorado: servo abissal –1 PM', custo(), 2);
});

caso('Exóticas como marcial de duas mãos, armaduras com efeito e itens mágicos (LB p. 103–111, 122, 281–287)', () => {
  const arma = (f, nome) => f.ataques.find((a) => a.nome === nome);
  const so = montar('humano', 'soldado', 1, { for: 3 }, (e) => { e.equipamento.possuidos = [{ ref: 'espada-bastarda' }, { ref: 'machado-anao' }, { ref: 'sabre-elfico' }]; });
  let f = R.calcular(so);
  igual('soldado com espada bastarda: sem –5 e com o dano de duas mãos', [arma(f, 'Espada bastarda').notas.some((n) => /não proficiente/.test(n)), arma(f, 'Espada bastarda').dano], [false, '1d12+3']);
  igual('machado anão: nota de duas mãos', arma(f, 'Machado anão').notas.includes('só com as duas mãos (como arma marcial)'), true);
  igual('sabre élfico: 1d10 com duas mãos', arma(f, 'Sabre élfico').dano, '1d10+3');
  const la = R.calcular(montar('humano', 'ladino', 1, { des: 3 }, (e) => { e.equipamento.possuidos = [{ ref: 'espada-bastarda' }]; }));
  igual('ladino sem armas marciais: –5', arma(la, 'Espada bastarda').notas.includes('não proficiente –5'), true);
  const me = R.calcular(montar('humano', 'soldado', 12, { for: 3 }, (e) => { e.equipamento.possuidos = [{ ref: 'espada-bastarda' }]; vaga(e, 12, 'mestre-em-arma', 'classe', 'espada-bastarda'); }));
  igual('Mestre em Arma na espada bastarda de duas mãos: 1d12 → 3d6', arma(me, 'Espada bastarda').dano.startsWith('3d6'), true);

  const comArmadura = (raca, ref) => R.calcular(montar(raca, 'soldado', 1, {}, (e) => { e.equipamento.compras = ref ? [{ ref, qtd: 1 }] : []; }));
  igual('armadura acolchoada: +2 em Fortitude', pericia(comArmadura('humano', 'armadura-acolchoada'), 'fortitude').total - pericia(comArmadura('humano', null), 'fortitude').total, 2);
  igual('cota de anéis: 9m → 7,5m', comArmadura('humano', 'cota-de-aneis').deslocamento, 7.5);
  igual('cota de anéis não reduz o anão (Devagar e Sempre)', comArmadura('anao', 'cota-de-aneis').deslocamento, 6);

  igual('manto camuflado aceita Aprimorado', R.melhoriasDoItem({ ref: 'manto-camuflado', melhorias: [] }).find((m) => m.id === 'aprimorado').motivo, null);
  const ve = R.calcular(montar('humano', 'ladino', 1, {}, (e) => {
    e.equipamento.possuidos = [{ ref: 'manto-camuflado', melhorias: ['aprimorado'] }, { ref: 'instrumentos-de-oficio', param: 'oficio:cozinheiro', melhorias: ['aprimorado'] }];
  }));
  const item = (f, ref) => f.equipamento.itens.find((i) => i.ref === ref);
  igual('manto aprimorado: +1 vira nota (só no terreno)', item(ve, 'manto-camuflado').notas.includes('+1 em Furtividade no terreno do manto'), true);
  igual('instrumentos de cozinheiro aprimorados: +1 em Ofício (cozinheiro)', item(ve, 'instrumentos-de-oficio').efeitosItem.some((x) => x.p === 'oficio:cozinheiro' && x.v === 1), true);

  const mg = R.calcular(montar('humano', 'soldado', 1, { for: 2 }, (e) => {
    e.equipamento.possuidos = [{ magico: 'carapaca-demoniaca' }, { magico: 'martelo-fiel' }, { magico: 'cetro-ardente' }];
    e.equipamento.compras = [{ ref: 'bandoleira-de-pocoes', qtd: 1 }];
  }));
  igual('Carapaça Demoníaca é macabra: +2 em Intimidação, –2 em Diplomacia', [pericia(mg, 'intimidacao').outros, pericia(mg, 'diplomacia').outros], [2, -2]);
  igual('Martelo Fiel maciço: x3 → x4, arremessável', [arma(mg, 'Martelo Fiel').critico, arma(mg, 'Martelo Fiel').notas.some((n) => /arremessável/.test(n))], ['x4', true]);
  igual('Cetro Ardente é energético', item(mg, 'cetro-elemental').notas.includes('magias de dano: +1d6'), true);
  igual('bandoleira de poções conta como vestida', [item(mg, 'bandoleira-de-pocoes').usavel, item(mg, 'bandoleira-de-pocoes').uso], [true, 'vestido']);
  const ma = montar('humano', 'mago', 1, { int: 3 }, (e) => { e.escolhas['classe:tradicao'] = 'erudita'; });
  const cd0 = R.calcular(ma).conjuracoes[0].cd;
  const pm0 = R.calcular(ma).pm;
  ma.equipamento.possuidos = [{ magico: 'varinha-eterna' }];
  const fv = R.calcular(ma);
  igual('Varinha Eterna: varinha arcana poderosa (+2 na CD) e +20 PM', [fv.conjuracoes[0].cd - cd0, fv.pm - pm0], [2, 20]);
});

console.log(`\n${total - falhas}/${total} verificações passaram.`);
process.exit(falhas ? 1 : 0);
