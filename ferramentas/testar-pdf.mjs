// Gera um PDF de exemplo (clérigo anão) para conferir o preenchimento.
// Uso: node ferramentas/testar-pdf.mjs [saida.pdf]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
globalThis.PDFLib = require(path.join(RAIZ, 'js/vendor/pdf-lib.min.js'));
for (const f of ['js/ficha-modelo.js', 'js/dados/gerado.js', 'js/dados/mecanica.js', 'js/dados/montar.js', 'js/regras.js', 'js/pdf.js']) require(path.join(RAIZ, f));
const { regras: R, pdf: P } = globalThis.GHANOR;

const e = R.estadoNovo();
e.atributos.base = { for: 1, des: 0, con: 2, int: 1, sab: 3, car: 0 }; // 1+2+1+4 = 8 (+2 de sobra ficam em Car 2? não: testa pendência)
e.atributos.base.car = 1; e.atributos.base.des = 1; // 10
e.raca = 'anao'; e.classe = 'clerigo'; e.origem = 'acolito';
e.escolhas['classe:santo'] = 'sao-theodric';
e.escolhas['classe:pericias'] = ['cura', 'luta'];
e.escolhas['int:pericias'] = ['oficio:armeiro'];
e.magias = ['bencao', 'curar-ferimentos', 'escudo-da-fe'];
e.equipamento = { ...e.equipamento, armaSimples: 'maca', armadura: 'brunea', dinheiroInicial: 13, compras: [{ ref: 'espada-longa', qtd: 1 }, { ref: 'tocha', qtd: 3 }] };
e.descricao = { personagem: 'Beldur Martelo-Fundo', jogador: 'Teste', idade: '19', aparencia: 'Barba trançada com anéis de bronze; olhar de quem conta moedas e orações.', personalidade: 'Teimoso, leal, mas ri fácil de piadas ruins.', historico: 'Criado num mosteiro de São Theodric depois que a cidadela da família desabou.', objetivo: 'Reerguer a cidadela.' };
const f = R.calcular(e);
console.log('avisos:', f.avisos);
console.log('pendências:', f.pendencias);
const { bytes, faltando } = await P.gerarPDF(f, e);
const saida = process.argv[2] || path.join(RAIZ, 'exemplo.pdf');
fs.writeFileSync(saida, bytes);
console.log('campos não encontrados:', faltando);
console.log('salvo em', saida, Math.round(bytes.length / 1024), 'KB');

// multiclasse: o mesmo anão no 5º nível, clérigo 3 / soldado 2 (LB p. 25)
e.nivel = 5;
e.classeNoNivel = { 4: 'soldado', 5: 'soldado' };
const fm = R.calcular(e);
const pm = await P.gerarPDF(fm, e);
const doc = await globalThis.PDFLib.PDFDocument.load(pm.bytes);
const campoClasse = doc.getForm().getTextField('Classe').getText();
console.log('multiclasse:', fm.rotuloClasses, '· campo Classe:', JSON.stringify(campoClasse), '· nível:', doc.getForm().getTextField('Nível').getText(), '· faltando:', pm.faltando);
if (campoClasse !== 'Clérigo 3 / Soldado 2' || pm.faltando.length) { console.log('FALHOU: campo Classe da multiclasse'); process.exit(1); }
const saidaM = saida.replace(/\.pdf$/, '-multiclasse.pdf');
fs.writeFileSync(saidaM, pm.bytes);
console.log('salvo em', saidaM);

// itens que o personagem já tem: cinto do gigante (For +2), carrilhão (CD +1) e espada superior
e.equipamento.possuidos = [
  { magico: 'cinto-do-gigante' },
  { ref: 'carrilhao-consagrado', melhorias: [] },
  { ref: 'espada-longa', melhorias: ['certeira', 'cruel'] },
];
const fi = R.calcular(e);
const pi = await P.gerarPDF(fi, e);
const di = await globalThis.PDFLib.PDFDocument.load(pi.bytes);
const forca = di.getForm().getTextField('Força').getText();
const cdAntes = fm.magias[0].cd, cdDepois = fi.magias[0].cd;
const eqTxt = Array.from({ length: 7 }, (_, k) => di.getForm().getTextField('EQUIPAMENTO ' + (k + 1)).getText() || '').join(' ');
const ataque = fi.ataques.find((a) => /certeira/.test(a.nome));
console.log('itens possuídos: Força', JSON.stringify(forca), `(antes ${fm.atributos.for}) · CD ${cdAntes} → ${cdDepois} · ataque`, ataque && ataque.testeTexto, ataque && ataque.dano, '· páginas', di.getPageCount(), '· faltando:', pi.faltando);
const erros = [];
if (fi.atributos.for !== fm.atributos.for + 2) erros.push('Força não subiu 2');
if (cdDepois !== cdAntes + 1) erros.push('CD não subiu 1');
if (!/certeira, cruel/.test(eqTxt)) erros.push('equipamento sem as melhorias no nome');
if (!ataque) erros.push('ataque da espada superior sumiu');
if (pi.faltando.length) erros.push('campos faltando');
if (erros.length) { console.log('FALHOU:', erros.join('; ')); process.exit(1); }
const saidaI = saida.replace(/\.pdf$/, '-itens.pdf');
fs.writeFileSync(saidaI, pi.bytes);
console.log('salvo em', saidaI);

// Especialista (LB p. 50): um ponto antes de cada perícia escolhida e a legenda no alto da coluna
const el = R.estadoNovo();
el.atributos.base = { for: 0, des: 3, con: 1, int: 2, sab: 0, car: 0 };
el.raca = 'humano'; el.classe = 'ladino'; el.origem = 'rato';
el.escolhas['raca:atributos'] = ['des', 'con', 'sab'];
el.escolhas['classe:pericias'] = ['acrobacia', 'atletismo', 'enganacao', 'iniciativa', 'intuicao', 'investigacao', 'percepcao', 'pontaria'];
el.escolhas['classe:especialista'] = ['furtividade', 'percepcao'];
const circulos = [], textos = [];
const P0 = globalThis.PDFLib.PDFPage.prototype;
const [dc, dt] = [P0.drawCircle, P0.drawText];
P0.drawCircle = function (o) { circulos.push(o); return dc.call(this, o); };
P0.drawText = function (t, o) { textos.push(t); return dt.call(this, t, o); };
const pl = await P.gerarPDF(R.calcular(el), el, { anexo: false });
P0.drawCircle = dc; P0.drawText = dt;
console.log('especialista: pontos', circulos.length, '· legenda', textos.includes('Especialista (1 PM)'), '· faltando:', pl.faltando);
if (circulos.length !== 3 || !textos.includes('Especialista (1 PM)') || pl.faltando.length) { console.log('FALHOU: marcas de Especialista no PDF'); process.exit(1); }
