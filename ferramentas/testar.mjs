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

console.log(`\n${total - falhas}/${total} verificações passaram.`);
process.exit(falhas ? 1 : 0);
