// Embute as fontes de assets/fontes em css/fontes.css (data: URI), para o
// app funcionar abrindo o index.html direto do disco em qualquer navegador.
// Uso: node ferramentas/embutir-fontes.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pasta = path.join(RAIZ, 'assets', 'fontes');
const faces = [
  { familia: 'Cinzel', arquivo: 'Cinzel.woff2', peso: '400 900', estilo: 'normal' },
  { familia: 'Alegreya Sans', arquivo: 'AlegreyaSans-400.woff2', peso: '400', estilo: 'normal' },
  { familia: 'Alegreya Sans', arquivo: 'AlegreyaSans-400i.woff2', peso: '400', estilo: 'italic' },
  { familia: 'Alegreya Sans', arquivo: 'AlegreyaSans-500.woff2', peso: '500', estilo: 'normal' },
  { familia: 'Alegreya Sans', arquivo: 'AlegreyaSans-700.woff2', peso: '700', estilo: 'normal' },
];
let css = '/* Gerado por ferramentas/embutir-fontes.mjs. Cinzel e Alegreya Sans: SIL Open Font License 1.1 (assets/fontes/OFL-*.txt). */\n';
for (const f of faces) {
  const b64 = fs.readFileSync(path.join(pasta, f.arquivo)).toString('base64');
  css += `@font-face{font-family:'${f.familia}';font-style:${f.estilo};font-weight:${f.peso};font-display:swap;src:url(data:font/woff2;base64,${b64}) format('woff2');}\n`;
}
fs.mkdirSync(path.join(RAIZ, 'css'), { recursive: true });
fs.writeFileSync(path.join(RAIZ, 'css', 'fontes.css'), css);
console.log('css/fontes.css:', Math.round(css.length / 1024), 'KB');
