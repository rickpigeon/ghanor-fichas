# Ghanor Fichas

Assistente de criação de personagens de **A Lenda de Ghanor RPG**, passo a passo, que preenche a **ficha oficial editável em PDF**.

Ele segue os oito passos do livro básico (LB p. 14) e aplica sozinho o que raça, classe e origem concedem: atributos, PV, PM, perícias treinadas, proficiências, itens, magias concedidas e os bônus de cada habilidade. Você só faz as escolhas que as regras pedem.

## Como usar

Abra o `index.html` num navegador atual (testado no Edge). Não precisa instalar nada nem ter internet: tudo, incluindo o PDF da ficha e as fontes, está dentro da pasta.

- O progresso fica salvo no próprio navegador.
- **Salvar** (no topo) baixa a ficha num arquivo `.json`; **Abrir** carrega esse arquivo, em qualquer computador.
- Há dois temas: o claro (o papel da ficha oficial) e o noturno. O app segue o modo do sistema; o botão de lua/sol no canto do topo troca, e a escolha fica salva no navegador. Voltar ao mesmo modo do sistema apaga a escolha, e o app volta a seguir o sistema. Impresso, sai sempre no claro.
- No último passo, **Baixar PDF editável** gera a ficha oficial preenchida. Os campos continuam editáveis em qualquer leitor de PDF. Se quiser, o PDF ganha páginas de anexo com o texto completo das habilidades, do santo ou da tradição, da origem, dos poderes, das magias e a lista de itens.

## O que cobre

- **Livro básico:** as 7 raças, as 11 classes (com os 5 santos e as 5 tradições arcanas), as 30 origens, as 27 perícias, os poderes gerais e de classe com conferência de pré-requisitos, o equipamento inicial, a loja e as magias de todos os círculos de cada lista.
- **Do 1º ao 20º nível** (escolha no Início ou com o − / + do painel). O nível muda:
  - PV (Con em todos os níveis, mínimo 1 por nível) e PM;
  - metade do nível e treino nas perícias (+2/+4/+6);
  - as habilidades da tabela de cada classe, com os valores do nível (Fúria, Ataque Furtivo, Redução de Dano, Esquiva Sagaz…) e as escolhas que elas pedem (Explorador, Caminho do Cavaleiro, Estratégia de Defesa);
  - uma vaga de poder por nível a partir do 2º: poder de classe, poder geral ou, para o aberrante, mutação. O pré-requisito é conferido no nível da vaga, e o Aumento de Atributo só vale uma vez por patamar para o mesmo atributo;
  - magias conhecidas, círculo máximo, CD e limite de PM;
  - o dinheiro inicial, pela Tabela 3-1 em vez dos 4d6 PP (o Aristocrata soma os 300 PP × nível de cada nível).
- **Multiclasse** (LB p. 25), no passo Classe, em "Classe de cada nível": o 1º nível é da classe escolhida na lista e cada nível seguinte pode ser de outra classe. O app aplica:
  - PV: o 1º nível de uma classe nova dá os PV de nível seguinte (+Con), não os iniciais; os PM das classes se somam;
  - perícias e proficiências só da classe do 1º nível;
  - as habilidades de cada classe pelo nível nela (Ataque Furtivo de ladino 3 é 2d6, mesmo num personagem de 5º nível);
  - vaga de poder de classe a partir do 2º nível naquela classe (o nível que abre uma classe nova não tem vaga), e pré-requisitos como "6º nível de ladino" contam só os níveis nessa classe;
  - magias separadas por classe, cada uma com sua lista, quantidade e círculo; o limite de PM de magias e habilidades de classe é o nível na classe (LB p. 181), e a CD usa o nível de personagem (LB p. 184). Um atributo de magia soma aos PM uma vez só, mesmo com duas classes que o usam;
  - na ficha em PDF, o campo Classe fica "Ladino 3 / Soldado 2" e o anexo traz uma seção por classe.
- **Itens que o personagem já tem**, no fim do passo Equipamento: os 112 itens mágicos do livro básico (LB p. 278–287) e qualquer item do catálogo com melhorias (LB p. 122–125), além de vestuário, esotéricos e ferramentas. O app aplica:
  - os efeitos na ficha: atributos (o Cinto do Gigante sobe a Força, e isso conta para pré-requisitos), perícias, Defesa, PV, PM, RD, deslocamento, CD e limite de PM de magia, ataque, dano, margem e multiplicador das armas;
  - as melhorias com os pré-requisitos e exclusões da Tabela 3-8 (Pungente no lugar de Certeira, Atroz no lugar de Cruel, Magistral no lugar de Aprimorado), as de mortífice e o Arcanium (+2/+2 na arma, +2 na Defesa, +1 na CD do esotérico), até 4 por item;
  - bônus de itens na mesma característica não se somam: vale o maior (LB p. 277). Penalidades se somam;
  - só 4 itens vestidos dão benefício (LB p. 97); armadura e escudo não contam. Passou disso, o item avisa e para de valer até você desmarcar outro;
  - uma magia recebe só um esotérico (LB p. 116): o app usa o melhor para cada classe conjuradora;
  - preço de item superior pela Tabela 3-7 (300 / 3.000 / 9.000 / 18.000 PP pela quantidade de melhorias), descontado do dinheiro só se você marcar. Item mágico não tem preço fixo: o app mostra a faixa (menor, médio, maior).
- **Ataques**, num passo próprio depois de Magias. Cada arma lista o ataque normal e as formas que o personagem tem, já com a conta: poderes gerais (Ataque Poderoso, Corte Lacerante, Inclemente, Matador de Gigantes, Carga de Cavalaria, Mira Apurada), habilidades de classe (Fúria, Ataque Furtivo, Duelo, Marca da Presa, Ataque Disciplinado, Inspiração), poderes de classe (Golpe Poderoso, Investida Imprudente e Destruidora, Valentão, Escaramuça, Touché, Santificar Arma e outros) e magias (Arma Mágica e seus aprimoramentos, Bênção, Oração, Juramento Sagrado). Também:
  - **ataques montados**: uma arma com várias formas juntas (por exemplo, Arma Mágica + Ataque Poderoso + Ataque Furtivo), mais situações (flanquear, investida, Bênção ou Oração de um aliado) e ajustes do mestre (teste, dano extra, margem, PM);
  - **ataques escritos à mão**, para o que o app não conhece;
  - a conta segue o acúmulo do livro (LB p. 183): bônus de duas magias não se somam, vale o maior (a Oração diz que acumula); o +2 de flanco e de investida conta uma vez; a troca de atributo da Arma Mágica só entra se o atributo da magia for maior;
  - a ficha oficial tem 4 linhas de ataque: você marca quais vão nela (sem marcar, vão as armas, depois os montados, depois as formas). O nome que não cabe no campo usa a versão curta ("Martelo + A. Mágica + Poderoso") e, se ainda assim não couber, sai cortado com "…". Todas as formas, com a regra de quando valem, vão para o anexo, junto das ações extras (Emboscar, Ataque Extra, Frenesi).
- **Dragão Brasil Especial Ghanor** (pode ser desligada no passo Início): raças cambionte e nefilim, tradição Primal, os santos Cyrilla, Lara, N e Ruff e as 7 magias novas.
- Atributos por compra de pontos, por rolagem (4d6, descartando o menor, com a regra da soma mínima 6) ou por valores livres.

## Limites desta versão

- As **distinções** da Dragão Brasil ainda não estão no app.
- Companheiro animal, familiar, forma selvagem e outros poderes que criam fichas à parte entram só como texto.
- Alguns efeitos são situacionais e entram na ficha só como texto, sem conta: Foco em Perícia e afins. Os que mudam ataque ou dano (Fúria, Ataque Furtivo e outros) viram formas de ataque no passo Ataques. As perícias do Especialista do ladino (tantas quanto a Int) são marcadas no passo Perícias. Elas aparecem com a etiqueta "especialista" na tabela de perícias e no painel lateral, na revisão e no anexo. Na ficha em PDF, ganham um ponto ao lado do nome, com a legenda "Especialista (1 PM)" no alto da coluna, porque a ficha oficial não tem campo para isso. O bônus delas é gastar 1 PM para dobrar o treino num teste, então o valor da perícia na ficha não muda. Ataque Preciso e Estilo de Uma Arma dependem de a outra mão estar vazia: aparecem como nota no ataque. O bônus do Estilo de Arremesso numa arma arremessável (adaga, lança, machadinha) também é nota, porque só vale quando ela é arremessada.
- Espada bastarda, machado anão e sabre élfico sem a proficiência com armas exóticas: quem tem armas marciais usa a arma com as duas mãos, sem o –5 e com o dano de duas mãos (LB p. 103, 105 e 106). O ataque traz a nota "só com as duas mãos".
- Ainda não têm conta: o Aspecto da Primavera (escolher magias de Carisma com –1 PM), os familiares do mago e os poderes que dão ataques extras na rodada além de Emboscar, Ataque Extra e Frenesi (Ambidestria, Estilo de Duas Armas, Ataque com Escudo, Arremesso Múltiplo e afins). Eles aparecem só como texto da habilidade.
- As duas perícias do Amnésico são "à escolha do mestre": o app deixa marcar, mas o mestre decide.
- O Amnésico tem também uma escolha **opcional** de "proficiências do passado" (armaduras pesadas, escudos, armas marciais ou exóticas, ou uma arma específica, como o martelo de batalha). O livro não dá proficiências a essa origem (LB p. 64): a escolha existe para o mestre que decidir que o treinamento esquecido as inclui. Vazia, não vira pendência. Marcada, vale como qualquer proficiência: tira a penalidade de armadura não proficiente e o –5 no ataque, libera a brunea no equipamento inicial e cumpre pré-requisitos. O anexo do PDF a lista como decisão do mestre. A proficiência com uma única arma marcial não dá a arma marcial inicial, que o livro reserva a quem tem o grupo inteiro (LB p. 95).
- Nas formas de ataque, "aliado" é "criatura amistosa" (o livro não diz se Bênção e Oração afetam quem as lança): o app as mostra nas armas de quem as conhece e também como situação "de um aliado"; o mestre decide.
- Poderes ativados de itens mágicos (gastar PM, uma vez por dia, lançar uma magia) e bônus que dependem da situação (contra frio, com o capuz no rosto, na 1ª rodada) entram como nota no cartão do item e como texto no anexo do PDF, sem conta. Os itens mágicos da Dragão Brasil ainda não estão na lista.

## Decisões sobre contradições do livro

O próprio livro se contradiz em alguns pontos. O app escolhe uma leitura e avisa na ficha:

| Ponto | O que o app faz |
|---|---|
| PM por nível de druida, ladino e mago: a Tabela 1-3 (p. 24) diz 5, 3 e 6; as páginas das classes dizem 3, 4 e 5 | Usa as páginas das classes |
| Elfo mago: Magia Antiga troca Int por Sab nas magias arcanas | Soma Sab (e não Int) nos PM e na CD |
| Membro de Gangue: a tabela fala em +1 de dano; o texto, em ação extra | Usa o texto da origem |
| Magias cujo círculo na lista difere do cabeçalho da magia (por exemplo, Mensagem Secreta) | Usa o círculo do cabeçalho |
| Âncora Dimensional não tem descrição no livro | Mostra um aviso no lugar do texto |
| Melhoria Polida: a Tabela 3-8 diz +2 na Defesa; o texto da melhoria, +5 na 1ª rodada com luz | Usa o texto, como nota (é situacional) |
| Montanha-irmã: o texto fala em Defesa +15 no total; armadura completa (+10) com o bônus do item (+4) dá 14 | Usa 14 |
| Totem Espiritual, tartaruga: dá a magia "Armadura Arcana", que não existe em Ghanor (é nome de Tormenta20) | Dá Armadura Mágica, a equivalente |
| Longa Infância (meio-elfo, p. 22): o texto não diz se a segunda origem pode ser a mesma da principal | Deixa repetir. A segunda vez é a mesma habilidade, então os bônus fixos não acumulam (p. 183): valem só as escolhas dela (outro poder, outra magia, outro atributo, outro Ofício). Sem escolhas, a ficha avisa que não muda nada |

## Para quem mexe no código

Site estático, sem etapa de build e sem dependências externas. Os scripts são clássicos (não módulos) para funcionar abrindo o arquivo direto do disco.

```
index.html
css/estilo.css           estilo da interface
css/fontes.css           fontes embutidas (gerado)
js/app.js                o assistente: passos, painel e exportação
js/regras.js             motor de regras: recebe as escolhas e devolve a ficha calculada
js/pdf.js                preenche a ficha oficial e desenha o anexo (pdf-lib)
js/dados/gerado.js       texto dos livros convertido (gerado; não editar à mão)
js/dados/mecanica.js     mecânica escrita à mão: efeitos, escolhas e itens de cada raça, classe, origem…
js/dados/montar.js       junta texto e mecânica e confere as referências
js/ficha-modelo.js       a ficha oficial em base64 (gerado)
js/vendor/pdf-lib.min.js pdf-lib 1.17.1
assets/                  PDF original da ficha e as fontes
ferramentas/             geradores e testes (Node 18+)
```

Comandos (na pasta do projeto):

```sh
node ferramentas/testar.mjs                 # testes do motor de regras
node ferramentas/testar-pdf.mjs saida.pdf   # gera um PDF de exemplo
node ferramentas/gerar-dados.mjs <pasta>    # refaz js/dados/gerado.js a partir dos livros em Markdown
node ferramentas/embutir-ficha.mjs          # refaz js/ficha-modelo.js a partir de assets/
node ferramentas/embutir-fontes.mjs         # refaz css/fontes.css a partir de assets/fontes/
```

Cores: toda cor da interface sai dos tokens no topo de `css/estilo.css` (`:root`); o tema noturno é o bloco `:root[data-tema='escuro']`, que só troca valores. O `<head>` do `index.html` põe `data-tema` antes de pintar, para não piscar; `aplicarTema()` em `js/app.js` cuida do botão e de mudanças no sistema. Cor nova entra como token nos dois blocos, nunca direto numa regra. No celular e em telas de toque, os controles têm 44px; os pequenos dentro de listas e tabelas ganham só a área de toque (um `::after` transparente).

`gerar-dados.mjs` lê os livros convertidos para Markdown (pasta `references` com `livro-basico/` e `suplementos/`), que não fazem parte deste repositório.

## Créditos

- *A Lenda de Ghanor RPG* e *Dragão Brasil Especial Ghanor* © Jambô Editora e Nerdcast. Os textos de regras reproduzidos aqui pertencem aos autores; este é um projeto de fã, sem fins comerciais.
- Ficha editável: Diemis Kist para o Movimento RPG.
- [pdf-lib](https://github.com/Hopding/pdf-lib), licença MIT (`js/vendor/pdf-lib-LICENSE.md`).
- Fontes Cinzel e Alegreya Sans, SIL Open Font License 1.1 (`assets/fontes/`).
- Ícones [Kubai Icons](https://icons.kubai.design/) (estilo linear, duas cores), licença MIT (`assets/LICENSE-kubai-icons.txt`). Ficam em `js/app.js` (`IC`): a cor escura é `currentColor` e a clara vem de `--ic-claro` no CSS.
