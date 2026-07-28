# Changelog — Itens implementados

> Depois de descompactar, rode `npm install` (o `node_modules` não foi incluído
> no zip para reduzir o tamanho — o `package-lock.json` está presente para uma
> instalação reprodutível) e depois `npm start` para testar, ou `npm run build`
> / `npm run build:win` / `npm run build:mac` / `npm run build:linux` para gerar
> os instaladores.

## 1. Múltiplas fichas (seletor de personagem)
- Novo seletor `<select id="characterSelect">` no topo da ficha, populado via
  `window.api.listCharacters()` (já existia na API, agora é chamado).
- Botões **+ Novo Personagem**, **Renomear** e **Excluir**.
- Trocar de personagem salva a ficha atual, guarda o nome do personagem ativo
  em `localStorage` (`ficha-active-character` — só o *nome*, os dados
  continuam 100% em arquivo) e dá `location.reload()`: reinicializa toda a
  página/estado sem reiniciar o processo do Electron.
- "Novo Personagem" pede o nome (modal de prompt customizado, ver item novo em
  `ui.js`/`customPrompt`) e reseta a ficha para um estado em branco antes de
  salvar (em vez de herdar os dados de exemplo do "Tufo").
- Arquivo principal: `persistence.js` (variável `CHARACTER_SLUG` agora é
  dinâmica em vez de fixa).

## 2. Espaços de magia calculados por classe
- `tables.js`: `spellLevels` fixo foi substituído por `updateSpellSlots()`,
  que lê a tabela de Classes & Multiclasse e recalcula os totais da tabela de
  Espaços de Magia automaticamente a cada alteração (nível, classe, subclasse
  ou Dado de Vida).
- Implementa a tabela padrão de progressão de conjurador (completo/meio/terço)
  e a tabela de multiclasse do PHB (`FULL_CASTER_SLOTS`, níveis 1–20).
- Bruxo (conjurador de pacto) é tratado à parte: aparece como um aviso
  informativo abaixo da tabela ("Magia de Pacto"), já que esse pool não soma
  com o dos outros conjuradores e recarrega em Descanso Curto.
- Guerreiro/Ladino só contam como conjuradores de terço se a Subclasse
  contiver "Cavaleiro Arcano"/"Eldritch Knight" ou "Trapaceiro Arcano"/
  "Arcane Trickster".
- A coluna "Gastos" nunca é tocada pelo recálculo — só o "Total".

## 3. PV Máximo calculado (em vez de editado manualmente)
- Nova coluna **Dado de Vida** (d6/d8/d10/d12) na tabela de Classes &
  Multiclasse.
- `calc.js`: `computeHitPointsMax()` soma, para cada nível de cada classe, o
  dado de vida (máximo no 1º nível do personagem, média arredondada para cima
  nos demais níveis — inclusive o 1º nível de uma classe multiclasse) + mod.
  de Constituição por nível.
- Checkbox **"PV rolado (manual)"** ao lado do campo: quando marcado, o campo
  volta a ser editável livremente (para quem rolou o dado em vez de usar a
  média); quando desmarcado (padrão), o campo fica somente leitura e
  recalculado automaticamente.

## 4. Empacotamento / build (Electron)
- `package.json`: adicionado bloco `"files"` explícito (evita empacotar lixo
  se dependências forem adicionadas no futuro).
- Ícones multiplataforma gerados a partir do `icon.ico` existente:
  `build/icon.icns` (macOS) e `build/icons/{16,32,48,64,128,256,512,1024}.png`
  + `build/icon.png` (Linux/AppImage). Configurados em `build.mac.icon` e
  `build.linux.icon`.
- `electron-updater` adicionado como dependência real (`npm install` já
  rodado, presente no `package-lock.json`) e integrado em `main.js`
  (`initAutoUpdate()`), protegido por `try/catch` e só ativo em builds
  empacotadas (`app.isPackaged`).
- `build.publish` configurado como exemplo (`provider: "github"`) — troque
  `owner`/`repo` pelos seus antes de publicar de verdade.
- A pasta `dist/` antiga (referenciando o `script.js` legado) foi removida.
  Rode `npm run build` para gerar uma nova.

## 5. Validação e robustez de entrada
- `min`/`max` reforçados em: atributos (1–30), Deslocamento, CA base,
  bônus extras de CA/Iniciativa/Percepção Passiva, PV atual/temporário,
  recursos de classe (atual/máximo), nível de classe (1–20).
- Guardas de nulidade adicionadas em `tables.js` (armas, magias, recursos,
  inventário, descansos) e `calc.js`/`persistence.js`: qualquer bloco que
  antes assumia `weaponsTableBody`/`spellsTableBody`/`resourcesTableBody`/
  `inventoryTableBody`/`classesTableBody` sempre presentes agora verifica
  antes de agir, relevante agora que o código é modular e cada arquivo não
  controla o HTML completo.

## 6. UX menor
- **Sobrecarga de peso**: destaque muito mais forte (fundo sólido na cor de
  destaque + ícone de aviso "⚠ Sobrecarregado —"), não só a cor do texto.
- **Atalhos de teclado**: tecla `I` rola Iniciativa; teclas `1`–`6` rolam o
  Teste de Resistência de FOR/DES/CON/INT/SAB/CAR. Desativados enquanto o
  foco estiver em um campo de formulário ou um modal estiver aberto. Dica
  visível no card de Testes de Resistência.
- **Indicador de "não salvo"**: agora com fundo, cor e negrito sempre que
  houver alterações pendentes (antes era só um texto discreto e semi-
  transparente).

## Extras não pedidos explicitamente, mas necessários para os itens acima
- Novo modal `customPrompt` em `ui.js` (padrão do `customConfirm` já
  existente), usado para nomear/renomear personagens sem o `window.prompt()`
  nativo (que tem o mesmo problema de foco do `window.confirm()` já
  documentado no código).
- `clearCustomRefEntries()` em `reference.js`, usado ao criar um personagem
  novo para não herdar entradas customizadas da Referência do personagem
  anterior.
