// ============================================================
// calc.js — Cálculos automáticos da ficha (CA, Iniciativa, PP,
// Conjuração, Proficiência, Testes de Resistência, Perícias,
// Exaustão) e os modificadores de atributo.
// ============================================================

// ---------- Modificadores de atributo ----------
export function abilityMod(score) {
  return Math.floor((score - 10) / 2);
}

export function formatMod(mod) {
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

// Ordem das linhas .ability-row no HTML: FOR, DES, CON, INT, SAB, CAR
export const ABILITY_INDEX = { FOR: 0, DES: 1, CON: 2, INT: 3, SAB: 4, CAR: 5 };
export const ABILITIES = ['FOR', 'DES', 'CON', 'INT', 'SAB', 'CAR'];

export const SKILLS = [
  { id: 'acrobacia', name: 'Acrobacia', ability: 1 },
  { id: 'arcanismo', name: 'Arcanismo', ability: 3 },
  { id: 'atletismo', name: 'Atletismo', ability: 0 },
  { id: 'atuacao', name: 'Atuação', ability: 5 },
  { id: 'enganacao', name: 'Enganação', ability: 5 },
  { id: 'furtividade', name: 'Furtividade', ability: 1 },
  { id: 'historia', name: 'História', ability: 3 },
  { id: 'intimidacao', name: 'Intimidação', ability: 5 },
  { id: 'intuicao', name: 'Intuição', ability: 4 },
  { id: 'investigacao', name: 'Investigação', ability: 3 },
  { id: 'lidarAnimais', name: 'Lidar com Animais', ability: 4 },
  { id: 'medicina', name: 'Medicina', ability: 4 },
  { id: 'natureza', name: 'Natureza', ability: 3 },
  { id: 'percepcao', name: 'Percepção', ability: 4 },
  { id: 'persuasao', name: 'Persuasão', ability: 5 },
  { id: 'prestidigitacao', name: 'Prestidigitação', ability: 1 },
  { id: 'religiao', name: 'Religião', ability: 3 },
  { id: 'sobrevivencia', name: 'Sobrevivência', ability: 4 },
];

export const CONDITIONS = [
  'Agarrado', 'Amedrontado', 'Atordoado', 'Caído', 'Cego', 'Enfeitiçado',
  'Envenenado', 'Impedido', 'Inconsciente', 'Incapacitado', 'Invisível',
  'Paralisado', 'Petrificado', 'Surdo',
];

// ---------- Catálogo de Armaduras (Manual do Jogador) ----------
// Cada entrada guarda a CA base, o requisito de Força (se houver) e se impõe
// Desvantagem em Furtividade. Ao escolher uma armadura específica, a CA Base
// é preenchida automaticamente (em vez de o jogador ter de sabê-la de cor ou
// digitar um valor incorreto), e o cálculo final de CA usa corretamente o
// limite de modificador de Destreza da categoria (leve = sem limite, média =
// no máx. +2, pesada = nenhum bônus de Destreza).
export const ARMOR_CATALOG = {
  light: [
    { value: 'acolchoada', label: 'Acolchoada', ac: 11, stealth: true },
    { value: 'couro', label: 'Couro', ac: 11, stealth: false },
    { value: 'couro-batido', label: 'Couro Batido', ac: 12, stealth: false },
  ],
  medium: [
    { value: 'gibao-peles', label: 'Gibão de Peles', ac: 12, stealth: false },
    { value: 'cota-malha-parcial', label: 'Cota de Malha Parcial', ac: 13, stealth: false },
    { value: 'loriga-escamas', label: 'Loriga de Escamas', ac: 14, stealth: true },
    { value: 'couraca-peitoral', label: 'Couraça Peitoral', ac: 14, stealth: false },
    { value: 'placas-parcial', label: 'Placas Parcial', ac: 15, stealth: true },
  ],
  heavy: [
    { value: 'cota-aneis', label: 'Cota de Anéis', ac: 14, stealth: true, str: 0 },
    { value: 'cota-malha', label: 'Cota de Malha', ac: 16, stealth: true, str: 13 },
    { value: 'armadura-talas', label: 'Armadura de Talas', ac: 17, stealth: true, str: 15 },
    { value: 'placas', label: 'Placas', ac: 18, stealth: true, str: 15 },
  ],
};
const ARMOR_CUSTOM_VALUE = 'custom';

export function getAbilityMods() {
  const rows = document.querySelectorAll('[data-ability]');
  return Array.from(rows).map(row => {
    const score = parseInt(row.querySelector('.score').value, 10) || 10;
    return abilityMod(score);
  });
}

export function updateMods() {
  document.querySelectorAll('[data-ability]').forEach(row => {
    const score = parseInt(row.querySelector('.score').value, 10) || 10;
    row.querySelector('[data-mod]').textContent = formatMod(abilityMod(score));
  });
  computeAll();
}

document.querySelectorAll('.score').forEach(input => {
  input.addEventListener('input', updateMods);
});

// ---------- Cálculos Automáticos (CA, Iniciativa, Percepção, Conjuração, Proficiência) ----------
export const PROF_BY_LEVEL = [
  { max: 4, prof: 2 },
  { max: 8, prof: 3 },
  { max: 12, prof: 4 },
  { max: 16, prof: 5 },
  { max: 20, prof: 6 },
];

export function proficiencyForLevel(level) {
  const entry = PROF_BY_LEVEL.find(e => level <= e.max);
  return entry ? entry.prof : 6;
}

const levelInput = document.getElementById('level');
const profInput = document.getElementById('prof');
const acInput = document.getElementById('ac');
const initInput = document.getElementById('init');
const ppInput = document.getElementById('pp');
const armorTypeSel = document.getElementById('armorType');
const armorSpecificField = document.getElementById('armorSpecificField');
const armorSpecificSel = document.getElementById('armorSpecific');
const armorBaseInput = document.getElementById('armorBase');
const armorBaseField = document.getElementById('armorBaseField');
const armorBaseAutoBadge = document.getElementById('armorBaseAutoBadge');
const armorInfoNote = document.getElementById('armorInfoNote');
const udAbilitySel = document.getElementById('udAbility');
const udAbilityField = document.getElementById('udAbilityField');
const shieldSel = document.getElementById('shield');
const acExtraInput = document.getElementById('acExtra');
const initExtraInput = document.getElementById('initExtra');
const ppProfSel = document.getElementById('ppProf');
const ppExtraInput = document.getElementById('ppExtra');
const spellAbilitySel = document.getElementById('spellAbility');
const spellModInput = document.getElementById('spellMod');
const spellDCInput = document.getElementById('spellDC');
const spellAtkInput = document.getElementById('spellAtk');
const exhaustionInput = document.getElementById('exhaustion');
const exhaustionPenaltyInput = document.getElementById('exhaustionPenalty');
const exhaustionNote = document.getElementById('exhaustionNote');
const speedInput = document.getElementById('speed');
const speedEffectiveInput = document.getElementById('speedEffective');
const classesTableBody = document.querySelector('#classesTable tbody');
const multiclassBadge = document.getElementById('multiclass');
const levelOverflowWarning = document.getElementById('levelOverflowWarning');
const hpMaxInput = document.getElementById('hpMax');
const hpMaxManualInput = document.getElementById('hpMaxManual');

function updateTotalLevel() {
  if (!classesTableBody || !levelInput) return;
  const rows = Array.from(classesTableBody.querySelectorAll('tr'));
  let total = 0;
  const parts = [];
  rows.forEach(tr => {
    const className = tr.querySelector('td:nth-child(1) input').value.trim();
    const lvl = parseInt(tr.querySelector('.class-level').value, 10) || 0;
    total += lvl;
    if (className && lvl > 0) parts.push(`${className} ${lvl}`);
  });
  const rawTotal = total;
  total = Math.max(1, Math.min(20, total || 1));
  levelInput.value = total;
  if (multiclassBadge) multiclassBadge.value = parts.join(' / ');

  // Se a soma real dos níveis das classes passar de 20 (o máximo em D&D 5e),
  // o campo "Nível Total" fica travado em 20 (usado no Bônus de Proficiência),
  // mas isso sozinho não deixava claro que os níveis das classes abaixo
  // continuavam somando mais do que isso — avisamos explicitamente aqui.
  if (levelOverflowWarning) {
    if (rawTotal > 20) {
      levelOverflowWarning.textContent =
        `A soma dos níveis das classes é ${rawTotal}, mas o máximo em D&D 5e é 20. ` +
        `O Nível Total e o Bônus de Proficiência estão usando 20 — ajuste os níveis das classes abaixo.`;
      levelOverflowWarning.style.display = '';
    } else {
      levelOverflowWarning.textContent = '';
      levelOverflowWarning.style.display = 'none';
    }
  }
}

// ---------- PV Máximo (calculado a partir do Dado de Vida de cada classe) ----------
// Regra 5e: no 1º nível do personagem (sempre a 1ª classe adquirida), o PV
// máximo usa o valor MÁXIMO do dado de vida + mod. de CON. Em todos os
// níveis seguintes — inclusive o 1º nível de uma classe obtida depois via
// multiclasse — usa-se a MÉDIA do dado (arredondada para cima) + mod. de CON.
// Assumimos que a primeira linha da tabela de Classes & Multiclasse é a
// classe inicial do personagem (a ordem em que as classes foram adicionadas).
function averageHitDie(dieSize) {
  return Math.floor(dieSize / 2) + 1;
}

export function computeHitPointsMax() {
  if (!classesTableBody) return 1;
  const conMod = getAbilityMods()[ABILITY_INDEX.CON];
  let total = 0;
  let isFirstLevelOverall = true;
  Array.from(classesTableBody.querySelectorAll('tr')).forEach(tr => {
    const levelEl = tr.querySelector('.class-level');
    const hitDieEl = tr.querySelector('.class-hitdie');
    const lvl = parseInt(levelEl && levelEl.value, 10) || 0;
    const dieSize = parseInt(hitDieEl && hitDieEl.value, 10) || 8;
    for (let i = 0; i < lvl; i++) {
      if (isFirstLevelOverall) {
        total += dieSize + conMod;
        isFirstLevelOverall = false;
      } else {
        total += averageHitDie(dieSize) + conMod;
      }
    }
  });
  return Math.max(1, total);
}

function updateHitPointsMax() {
  if (!hpMaxInput) return;
  const manual = Boolean(hpMaxManualInput && hpMaxManualInput.checked);
  hpMaxInput.readOnly = !manual;
  if (!manual) {
    hpMaxInput.value = computeHitPointsMax();
  }
}

if (hpMaxManualInput) {
  hpMaxManualInput.addEventListener('change', updateHitPointsMax);
}
if (classesTableBody) {
  classesTableBody.addEventListener('input', updateHitPointsMax);
}

const ARMOR_CATEGORY_LABELS = { light: 'Armadura Leve', medium: 'Armadura Média', heavy: 'Armadura Pesada' };

// Constrói TODAS as opções (de todas as categorias) uma única vez, agrupadas
// em <optgroup>. Isso é importante para a persistência: se as opções só
// existissem depois que o usuário trocasse a categoria, restaurar uma ficha
// salva falharia silenciosamente (o <select> ignora um .value que ainda não
// existe como opção). Com todas as opções sempre presentes, a armadura salva
// é restaurada corretamente não importa a ordem de carregamento.
function buildArmorSpecificOptions() {
  if (!armorSpecificSel) return;
  armorSpecificSel.innerHTML = '';
  const customOpt = document.createElement('option');
  customOpt.value = ARMOR_CUSTOM_VALUE;
  customOpt.textContent = 'Personalizada (definir CA manualmente)';
  armorSpecificSel.appendChild(customOpt);
  Object.entries(ARMOR_CATALOG).forEach(([category, list]) => {
    const group = document.createElement('optgroup');
    group.label = ARMOR_CATEGORY_LABELS[category] || category;
    group.dataset.category = category;
    list.forEach(armor => {
      const opt = document.createElement('option');
      opt.value = armor.value;
      opt.textContent = armor.label;
      opt.dataset.category = category;
      group.appendChild(opt);
    });
    armorSpecificSel.appendChild(group);
  });
}
if (armorSpecificSel) buildArmorSpecificOptions();

// Mostra apenas as armaduras da categoria atual (Leve/Média/Pesada) no menu,
// para o jogador não ver armaduras incompatíveis com o tipo escolhido.
function filterArmorSpecificOptions(category) {
  if (!armorSpecificSel) return;
  Array.from(armorSpecificSel.querySelectorAll('optgroup')).forEach(group => {
    group.hidden = group.dataset.category !== category;
  });
}

function findArmorPreset(value) {
  for (const list of Object.values(ARMOR_CATALOG)) {
    const found = list.find(a => a.value === value);
    if (found) return found;
  }
  return null;
}

function updateArmorFieldVisibility() {
  const type = armorTypeSel.value;
  const isSpecificCategory = (type === 'light' || type === 'medium' || type === 'heavy');
  armorBaseField.style.display = (type === 'unarmored-defense') ? 'none' : '';
  udAbilityField.style.display = (type === 'unarmored-defense') ? '' : 'none';
  if (armorSpecificField) {
    armorSpecificField.style.display = isSpecificCategory ? '' : 'none';
  }
  if (isSpecificCategory) {
    filterArmorSpecificOptions(type);
  }
}

// Quando o jogador troca manualmente o Tipo de armadura, a armadura
// específica escolhida antes deixa de fazer sentido (ex.: veio de "Leve" e
// agora é "Pesada"), então volta para "Personalizada". Isso só roda em uma
// troca real do usuário (evento "change"), não quando o valor é restaurado
// programaticamente ao carregar uma ficha salva — por isso fica fora de
// computeAll() e é registrado antes do listener genérico de recálculo.
if (armorTypeSel && armorSpecificSel) {
  armorTypeSel.addEventListener('change', () => {
    armorSpecificSel.value = ARMOR_CUSTOM_VALUE;
  });
}

// Aplica o preset de armadura escolhido (CA base, trava o campo "CA Base"
// para evitar valores incorretos, e mostra a nota de Força mínima / Furtividade).
function applyArmorPreset() {
  const type = armorTypeSel.value;
  const isSpecificCategory = (type === 'light' || type === 'medium' || type === 'heavy');
  let preset = null;
  if (isSpecificCategory && armorSpecificSel && armorSpecificSel.value !== ARMOR_CUSTOM_VALUE) {
    preset = findArmorPreset(armorSpecificSel.value);
  }
  if (preset) {
    armorBaseInput.value = preset.ac;
    armorBaseInput.readOnly = true;
    if (armorBaseAutoBadge) armorBaseAutoBadge.style.display = '';
  } else {
    armorBaseInput.readOnly = false;
    if (armorBaseAutoBadge) armorBaseAutoBadge.style.display = 'none';
  }
  if (armorInfoNote) {
    if (preset) {
      const notes = [];
      if (preset.stealth) notes.push('impõe Desvantagem em testes de Furtividade');
      if (preset.str) notes.push(`requer Força ${preset.str} (senão, Velocidade -3m)`);
      armorInfoNote.textContent = notes.length
        ? `${preset.label}: ${notes.join('; ')}.`
        : `${preset.label}: sem restrições adicionais.`;
      armorInfoNote.style.display = '';
    } else {
      armorInfoNote.style.display = 'none';
    }
  }
  return preset;
}


// computeAll() recalcula CA, iniciativa, percepção, conjuração, resistências
// e as 18 perícias inteiras a cada chamada — irrelevante em custo para uma
// única ficha, mas redundante quando vários campos disparam o recálculo "ao
// mesmo tempo" (ex.: um <select> que emite 'input' e 'change' para a mesma
// mudança, ou carregar valores em lote). scheduleComputeAll() agrupa
// chamadas feitas no mesmo frame em uma única execução de computeAll().
let computeAllScheduled = false;
export function scheduleComputeAll() {
  if (computeAllScheduled) return;
  computeAllScheduled = true;
  requestAnimationFrame(() => {
    computeAllScheduled = false;
    computeAll();
  });
}

export function computeAll() {
  if (!levelInput || !profInput) return;

  updateTotalLevel();
  updateHitPointsMax();
  const mods = getAbilityMods(); // [FOR, DES, CON, INT, SAB, CAR]
  const level = parseInt(levelInput.value, 10) || 1;
  const prof = proficiencyForLevel(level);
  profInput.value = prof;

  // ---- CA ----
  updateArmorFieldVisibility();
  const armorPreset = applyArmorPreset();
  const dexMod = mods[ABILITY_INDEX.DES];
  const armorBase = parseInt(armorBaseInput.value, 10) || 0;
  const shieldBonus = parseInt(shieldSel.value, 10) || 0;
  const acExtra = parseInt(acExtraInput.value, 10) || 0;
  let baseAC;
  switch (armorTypeSel.value) {
    case 'none':
      baseAC = 10 + dexMod;
      break;
    case 'light':
      baseAC = armorBase + dexMod;
      break;
    case 'medium':
      baseAC = armorBase + Math.min(dexMod, 2);
      break;
    case 'heavy':
      baseAC = armorBase;
      break;
    case 'unarmored-defense': {
      const secondaryMod = mods[parseInt(udAbilitySel.value, 10)] || 0;
      baseAC = 10 + dexMod + secondaryMod;
      break;
    }
    case 'tortle':
    default:
      baseAC = armorBase;
      break;
  }
  acInput.value = baseAC + shieldBonus + acExtra;

  // ---- Iniciativa ----
  const initExtra = parseInt(initExtraInput.value, 10) || 0;
  initInput.value = dexMod + initExtra;

  // ---- Percepção Passiva ----
  const wisMod = mods[ABILITY_INDEX.SAB];
  const ppProfLevel = parseInt(ppProfSel.value, 10) || 0; // 0, 1 (proficiente), 2 (especialização)
  const ppExtra = parseInt(ppExtraInput.value, 10) || 0;
  ppInput.value = 10 + wisMod + (ppProfLevel * prof) + ppExtra;

  // ---- Conjuração ----
  if (spellAbilitySel && spellModInput) {
    const spellAbilityMod = mods[parseInt(spellAbilitySel.value, 10)] || 0;
    spellModInput.value = spellAbilityMod;
    spellDCInput.value = 8 + prof + spellAbilityMod;
    spellAtkInput.value = formatMod(prof + spellAbilityMod);
  }

  // ---- Testes de Resistência ----
  ABILITIES.forEach((ab, i) => {
    const checkbox = document.getElementById(`saveProf_${ab}`);
    const bonusEl = document.getElementById(`saveBonus_${ab}`);
    if (!checkbox || !bonusEl) return;
    const bonus = mods[i] + (checkbox.checked ? prof : 0);
    bonusEl.textContent = formatMod(bonus);
  });

  // ---- Perícias ----
  SKILLS.forEach(skill => {
    const sel = document.getElementById(`skillProf_${skill.id}`);
    const bonusEl = document.getElementById(`skillBonus_${skill.id}`);
    if (!sel || !bonusEl) return;
    const profLevel = parseInt(sel.value, 10) || 0; // 0 nenhuma, 1 proficiente, 2 especialização
    const bonus = mods[skill.ability] + (profLevel * prof);
    bonusEl.textContent = formatMod(bonus);
  });

  // ---- Exaustão (regras 2024: até 10 níveis, -2 cumulativo em testes de d20,
  // -1,5m de velocidade por nível; 10 níveis = morte) ----
  if (exhaustionInput && exhaustionPenaltyInput && speedInput && speedEffectiveInput) {
    let exLevel = parseInt(exhaustionInput.value, 10) || 0;
    exLevel = Math.max(0, Math.min(10, exLevel));
    exhaustionInput.value = exLevel;
    exhaustionPenaltyInput.value = formatMod(-2 * exLevel);
    const strScore = parseInt((document.querySelectorAll('[data-ability] .score')[ABILITY_INDEX.FOR] || {}).value, 10) || 10;
    const armorStrPenalty = (armorPreset && armorPreset.str && strScore < armorPreset.str) ? 3 : 0;
    const baseSpeed = parseFloat(speedInput.value) || 0;
    const effectiveSpeed = Math.max(0, baseSpeed - 1.5 * exLevel - armorStrPenalty);
    speedEffectiveInput.value = Number.isInteger(effectiveSpeed) ? effectiveSpeed : effectiveSpeed.toFixed(1);
    if (exhaustionNote) {
      const strNote = armorStrPenalty
        ? ` Força insuficiente para a armadura: -3m adicionais de Velocidade.`
        : '';
      exhaustionNote.textContent = (exLevel >= 10
        ? 'Nível 10: o personagem morre (regras 2024).'
        : exLevel > 0
          ? `-1,5m de velocidade por nível já aplicado acima. Faltam ${10 - exLevel} níveis para a morte.`
          : 'Regras 2024: cada nível dá -2 cumulativo em testes de d20 e -1,5m de velocidade. 10 níveis = morte.'
      ) + strNote;
    }
  }
}

[levelInput, armorTypeSel, armorSpecificSel, armorBaseInput, udAbilitySel, shieldSel, acExtraInput,
 initExtraInput, ppProfSel, ppExtraInput, spellAbilitySel, exhaustionInput, speedInput].forEach(el => {
  if (el) {
    el.addEventListener('input', scheduleComputeAll);
    el.addEventListener('change', scheduleComputeAll);
  }
});

// ---------- Testes de Resistência (linhas) ----------
const savesBody = document.getElementById('savesBody');
const DEFAULT_SAVE_PROF = ['INT', 'SAB']; // Mago é proficiente nestes testes
if (savesBody) {
  ABILITIES.forEach(ab => {
    const row = document.createElement('tr');
    const checked = DEFAULT_SAVE_PROF.includes(ab) ? 'checked' : '';
    row.innerHTML = `
      <td class="ability-name">${ab}</td>
      <td class="center"><input type="checkbox" id="saveProf_${ab}" ${checked}></td>
      <td class="mod" id="saveBonus_${ab}" role="button" tabindex="0" aria-label="Rolar resistência de ${ab}">+0</td>
    `;
    savesBody.appendChild(row);
  });
  savesBody.querySelectorAll('input[type="checkbox"]').forEach(cb => {
    cb.addEventListener('change', scheduleComputeAll);
  });
}

// ---------- Perícias (linhas) ----------
const skillsBody = document.getElementById('skillsBody');
const DEFAULT_SKILL_PROF = { arcanismo: 1, historia: 1, investigacao: 1, furtividade: 1, enganacao: 1, acrobacia: 1, percepcao: 1 };
if (skillsBody) {
  SKILLS.forEach(skill => {
    const row = document.createElement('tr');
    const defaultProf = DEFAULT_SKILL_PROF[skill.id] || 0;
    row.innerHTML = `
      <td>${skill.name}</td>
      <td class="center">${ABILITIES[skill.ability]}</td>
      <td>
        <select id="skillProf_${skill.id}">
          <option value="0" ${defaultProf === 0 ? 'selected' : ''}>Nenhuma</option>
          <option value="1" ${defaultProf === 1 ? 'selected' : ''}>Proficiente</option>
          <option value="2" ${defaultProf === 2 ? 'selected' : ''}>Especialização</option>
        </select>
      </td>
      <td class="mod" id="skillBonus_${skill.id}" role="button" tabindex="0" aria-label="Rolar ${skill.name}">+0</td>
    `;
    skillsBody.appendChild(row);
  });
  skillsBody.querySelectorAll('select').forEach(sel => {
    sel.addEventListener('change', scheduleComputeAll);
  });
}

// ---------- Exaustão: reduz 1 nível (usado pelo Descanso Longo em tables.js) ----------
export function reduceExhaustionByOne() {
  if (!exhaustionInput) return;
  const current = parseInt(exhaustionInput.value, 10) || 0;
  exhaustionInput.value = Math.max(0, current - 1);
  computeAll();
}

export function getExhaustionLevel() {
  if (!exhaustionInput) return 0;
  return parseInt(exhaustionInput.value, 10) || 0;
}
