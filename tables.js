// ============================================================
// tables.js — Tabelas dinâmicas da ficha: Classes & Multiclasse,
// Espaços de magia, Armas, Magias/Truques, Recursos de Classe
// (com Descanso Curto/Longo), Inventário (com capacidade de
// carga) e o mecanismo genérico de remover/desfazer linhas.
// ============================================================

import { computeAll, scheduleComputeAll } from './calc.js';
import { reduceExhaustionByOne, getExhaustionLevel } from './calc.js';
import { customConfirm, safe } from './ui.js';
import { scheduleSave } from './persistence.js';

// ---------- Desfazer remoção de linha (Ctrl+Z) ----------
let lastRemovedRow = null;
const undoToast = document.getElementById('undoToast');
const undoToastBtn = document.getElementById('undoToastBtn');

function showUndoToast() {
  if (!undoToast) return;
  undoToast.style.display = 'flex';
  requestAnimationFrame(() => undoToast.classList.add('show'));
  clearTimeout(showUndoToast._t);
  showUndoToast._t = setTimeout(hideUndoToast, 6000);
}

function hideUndoToast() {
  if (!undoToast) return;
  undoToast.classList.remove('show');
  setTimeout(() => {
    if (!undoToast.classList.contains('show')) undoToast.style.display = 'none';
  }, 200);
}

function undoLastRemoval() {
  if (!lastRemovedRow) return;
  const { tbody, tr, nextSibling } = lastRemovedRow;
  if (nextSibling && nextSibling.parentElement === tbody) {
    tbody.insertBefore(tr, nextSibling);
  } else {
    tbody.appendChild(tr);
  }
  lastRemovedRow = null;
  computeAll();
  updateSpellSlots();
  updateCapacity();
  scheduleSave();
  hideUndoToast();
}

if (undoToastBtn) {
  undoToastBtn.addEventListener('click', undoLastRemoval);
}

document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && lastRemovedRow) {
    e.preventDefault();
    undoLastRemoval();
  }
});

// ---------- Handler genérico de remoção de linha (com undo) ----------
export function attachRemoveHandler(button) {
  button.addEventListener('click', () => {
    const tr = button.closest('tr');
    const tbody = tr.parentElement;
    lastRemovedRow = { tbody, tr, nextSibling: tr.nextElementSibling };
    tr.remove();
    scheduleSave();
    showUndoToast();
  });
}

// ---------- Reconstrução de tabela a partir de dados salvos ----------
export function rowValues(tr) {
  return Array.from(tr.querySelectorAll('input, select')).map(el => el.value);
}

export function applyRowValues(tr, values) {
  const els = tr.querySelectorAll('input, select');
  els.forEach((el, i) => {
    if (values[i] !== undefined) el.value = values[i];
  });
}

export function rebuildTable(tbody, rowsData, template) {
  tbody.innerHTML = '';
  rowsData.forEach(values => {
    const tr = document.createElement('tr');
    tr.innerHTML = template;
    applyRowValues(tr, values);
    tbody.appendChild(tr);
    attachRemoveHandler(tr.querySelector('.removeRow'));
  });
}

// ---------- Classes & Multiclasse ----------
const classesTableBody = document.querySelector('#classesTable tbody');
const addClassBtn = document.getElementById('addClassRow');

export const classRowTemplate = `
      <td><input type="text" placeholder="Classe"></td>
      <td><input type="text" placeholder="Subclasse"></td>
      <td><input type="number" class="class-level" min="1" max="20" value="1"></td>
      <td>
        <select class="class-hitdie">
          <option value="6">d6</option>
          <option value="8" selected>d8</option>
          <option value="10">d10</option>
          <option value="12">d12</option>
        </select>
      </td>
      <td><button class="removeRow">✕</button></td>
    `;

export function attachClassRowHandlers(tr) {
  tr.querySelectorAll('input, select').forEach(el => {
    el.addEventListener('input', scheduleComputeAll);
  });
  const removeBtn = tr.querySelector('.removeRow');
  if (removeBtn) {
    removeBtn.addEventListener('click', () => {
      lastRemovedRow = { tbody: classesTableBody, tr, nextSibling: tr.nextElementSibling };
      tr.remove();
      computeAll();
      updateSpellSlots();
      scheduleSave();
      showUndoToast();
    });
  }
}

if (classesTableBody) {
  classesTableBody.querySelectorAll('tr').forEach(attachClassRowHandlers);
  // Delegação: qualquer alteração dentro da tabela de Classes & Multiclasse
  // (nível, nome da classe/subclasse ou Dado de Vida) recalcula os Espaços
  // de Magia automaticamente — inclusive em linhas adicionadas depois.
  classesTableBody.addEventListener('input', updateSpellSlots);
}

if (addClassBtn) {
  addClassBtn.addEventListener('click', () => {
    const row = document.createElement('tr');
    row.innerHTML = classRowTemplate;
    classesTableBody.appendChild(row);
    attachClassRowHandlers(row);
    computeAll();
    updateSpellSlots();
    scheduleSave();
  });
}

// ---------- Espaços de magia (calculados a partir de Classes & Multiclasse) ----------
// Tabela padrão de conjurador (5e) usada tanto para uma única classe conjuradora
// completa quanto para o total multiclasse (PHB "Multiclass Spellcaster Table").
// Índice = nível de conjurador equivalente (1-20); valor = espaços por círculo 1-9.
const FULL_CASTER_SLOTS = {
  1: [2, 0, 0, 0, 0, 0, 0, 0, 0], 2: [3, 0, 0, 0, 0, 0, 0, 0, 0],
  3: [4, 2, 0, 0, 0, 0, 0, 0, 0], 4: [4, 3, 0, 0, 0, 0, 0, 0, 0],
  5: [4, 3, 2, 0, 0, 0, 0, 0, 0], 6: [4, 3, 3, 0, 0, 0, 0, 0, 0],
  7: [4, 3, 3, 1, 0, 0, 0, 0, 0], 8: [4, 3, 3, 2, 0, 0, 0, 0, 0],
  9: [4, 3, 3, 3, 1, 0, 0, 0, 0], 10: [4, 3, 3, 3, 2, 0, 0, 0, 0],
  11: [4, 3, 3, 3, 2, 1, 0, 0, 0], 12: [4, 3, 3, 3, 2, 1, 0, 0, 0],
  13: [4, 3, 3, 3, 2, 1, 1, 0, 0], 14: [4, 3, 3, 3, 2, 1, 1, 0, 0],
  15: [4, 3, 3, 3, 2, 1, 1, 1, 0], 16: [4, 3, 3, 3, 2, 1, 1, 1, 0],
  17: [4, 3, 3, 3, 2, 1, 1, 1, 1], 18: [4, 3, 3, 3, 3, 1, 1, 1, 1],
  19: [4, 3, 3, 3, 3, 2, 1, 1, 1], 20: [4, 3, 3, 3, 3, 2, 2, 1, 1],
};

// Magia de Pacto (Bruxo): pool separado, não soma com o total acima —
// recarrega em Descanso Curto, e não em Descanso Longo.
const PACT_MAGIC_SLOTS = {
  1: { slots: 1, level: 1 }, 2: { slots: 2, level: 1 }, 3: { slots: 2, level: 2 },
  4: { slots: 2, level: 2 }, 5: { slots: 2, level: 3 }, 6: { slots: 2, level: 3 },
  7: { slots: 2, level: 4 }, 8: { slots: 2, level: 4 }, 9: { slots: 2, level: 5 },
  10: { slots: 2, level: 5 }, 11: { slots: 3, level: 5 }, 12: { slots: 3, level: 5 },
  13: { slots: 3, level: 5 }, 14: { slots: 3, level: 5 }, 15: { slots: 3, level: 5 },
  16: { slots: 3, level: 5 }, 17: { slots: 4, level: 5 }, 18: { slots: 4, level: 5 },
  19: { slots: 4, level: 5 }, 20: { slots: 4, level: 5 },
};

const FULL_CASTER_CLASSES = ['mago', 'clerigo', 'druida', 'bardo', 'feiticeiro', 'sorcerer', 'wizard', 'cleric', 'druid', 'bard'];
const HALF_CASTER_CLASSES = ['paladino', 'patrulheiro', 'ranger', 'artifice', 'paladin'];
const PACT_CASTER_CLASSES = ['bruxo', 'warlock'];
// Guerreiro/Ladino só contam como conjuradores de terço com a subclasse certa.
const THIRD_CASTER_SUBCLASS_RULES = [
  { className: 'guerreiro', subclassPattern: /cavaleiro arcano|eldritch knight/i },
  { className: 'ladino', subclassPattern: /trapaceiro arcano|arcane trickster/i },
];

function normalizeClassName(str) {
  return (str || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().trim();
}

function classifyCasterRow(className, subclassName, level) {
  const cls = normalizeClassName(className);
  if (!cls || level <= 0) return null;
  if (PACT_CASTER_CLASSES.includes(cls)) return { type: 'pact', level };
  if (FULL_CASTER_CLASSES.includes(cls)) return { type: 'full', level };
  if (HALF_CASTER_CLASSES.includes(cls)) return { type: 'half', level };
  const thirdRule = THIRD_CASTER_SUBCLASS_RULES.find(r => r.className === cls && r.subclassPattern.test(subclassName || ''));
  if (thirdRule) return { type: 'third', level };
  return null;
}

export const slotsBody = document.getElementById('slotsBody');
const pactSlotsInfo = document.getElementById('pactSlotsInfo');

if (slotsBody) {
  for (let level = 1; level <= 9; level++) {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${level}º</td>
      <td><input type="number" min="0" value="0" readonly></td>
      <td><input type="number" min="0" value="0"></td>
    `;
    slotsBody.appendChild(row);
  }
}

// Recalcula os totais da tabela de Espaços de Magia (e o resumo de Magia de
// Pacto) a partir da tabela de Classes & Multiclasse. A coluna "Gastos" nunca
// é tocada aqui — só o total (1ª coluna de cada linha) é recalculado.
export function updateSpellSlots() {
  if (!slotsBody || !classesTableBody) return;

  let casterLevel = 0;
  let pactLevel = 0;

  Array.from(classesTableBody.querySelectorAll('tr')).forEach(tr => {
    const inputs = tr.querySelectorAll('input');
    const className = inputs[0] ? inputs[0].value : '';
    const subclassName = inputs[1] ? inputs[1].value : '';
    const levelEl = tr.querySelector('.class-level');
    const lvl = parseInt(levelEl && levelEl.value, 10) || 0;
    const info = classifyCasterRow(className, subclassName, lvl);
    if (!info) return;
    if (info.type === 'pact') { pactLevel += lvl; return; }
    if (info.type === 'full') casterLevel += lvl;
    else if (info.type === 'half') casterLevel += Math.floor(lvl / 2);
    else if (info.type === 'third') casterLevel += Math.floor(lvl / 3);
  });

  casterLevel = Math.max(0, Math.min(20, casterLevel));
  const totals = casterLevel > 0 ? FULL_CASTER_SLOTS[casterLevel] : [0, 0, 0, 0, 0, 0, 0, 0, 0];
  Array.from(slotsBody.querySelectorAll('tr')).forEach((tr, i) => {
    const totalInput = tr.querySelectorAll('input')[0];
    if (totalInput) totalInput.value = totals[i] || 0;
  });

  if (pactSlotsInfo) {
    if (pactLevel > 0) {
      const pact = PACT_MAGIC_SLOTS[Math.max(1, Math.min(20, pactLevel))];
      pactSlotsInfo.textContent =
        `Magia de Pacto (Bruxo, nível ${pactLevel}): ${pact.slots} espaço(s) de ${pact.level}º círculo — ` +
        `pool separado, recupera em Descanso Curto (não soma com a tabela acima).`;
      pactSlotsInfo.style.display = '';
    } else {
      pactSlotsInfo.textContent = '';
      pactSlotsInfo.style.display = 'none';
    }
  }
}

updateSpellSlots();

// ---------- Adicionar / remover armas ----------
export const weaponsTableBody = document.querySelector('#weaponsTable tbody');
const addWeaponBtn = document.getElementById('addWeaponRow');

export const weaponRowTemplate = `
    <td><input type="text" placeholder="Nome"></td>
    <td><input type="text" placeholder="+0 / 1d4"></td>
    <td><input type="text" placeholder="Tipo"></td>
    <td><input type="text" placeholder="Notas"></td>
    <td>
      <select class="weapon-mastery">
        <option value="">—</option>
        <option value="Cleave">Cleave</option>
        <option value="Graze">Graze</option>
        <option value="Nick">Nick</option>
        <option value="Push">Push</option>
        <option value="Sap">Sap</option>
        <option value="Slow">Slow</option>
        <option value="Topple">Topple</option>
        <option value="Vex">Vex</option>
      </select>
    </td>
    <td><button class="removeRow">✕</button></td>
  `;

if (weaponsTableBody) {
  weaponsTableBody.querySelectorAll('.removeRow').forEach(attachRemoveHandler);
}

if (addWeaponBtn && weaponsTableBody) {
  addWeaponBtn.addEventListener('click', () => {
    const row = document.createElement('tr');
    row.innerHTML = weaponRowTemplate;
    weaponsTableBody.appendChild(row);
    attachRemoveHandler(row.querySelector('.removeRow'));
    scheduleSave();
  });
}

// ---------- Adicionar / remover magias e truques ----------
export const spellsTableBody = document.querySelector('#spellsTable tbody');
const addSpellBtn = document.getElementById('addSpellRow');

export const spellRowTemplate = `
    <td><input type="text" placeholder="Nome"></td>
    <td><input type="text" placeholder="Círculo / Truque"></td>
    <td><input type="text" placeholder="Escola"></td>
    <td><input type="text" placeholder="Notas"></td>
    <td><button class="removeRow">✕</button></td>
  `;

if (spellsTableBody) {
  spellsTableBody.querySelectorAll('.removeRow').forEach(attachRemoveHandler);
}

if (addSpellBtn && spellsTableBody) {
  addSpellBtn.addEventListener('click', () => {
    const row = document.createElement('tr');
    row.innerHTML = spellRowTemplate;
    spellsTableBody.appendChild(row);
    attachRemoveHandler(row.querySelector('.removeRow'));
    scheduleSave();
  });
}

// ---------- Recursos de Classe & Descansos ----------
export const resourcesTableBody = document.querySelector('#resourcesTable tbody');
const addResourceBtn = document.getElementById('addResourceRow');
const shortRestBtn = document.getElementById('shortRestBtn');
const longRestBtn = document.getElementById('longRestBtn');

export const resourceRowTemplate = (name = '', current = '', max = '', recovery = 'longo') => `
    <td><input type="text" placeholder="Nome" value="${safe(name)}"></td>
    <td><input type="number" class="res-current" value="${safe(current)}"></td>
    <td><input type="number" class="res-max" value="${safe(max)}"></td>
    <td>
      <select class="res-recovery">
        <option value="curto" ${recovery === 'curto' ? 'selected' : ''}>Descanso Curto</option>
        <option value="longo" ${recovery === 'longo' ? 'selected' : ''}>Descanso Longo</option>
        <option value="ambos" ${recovery === 'ambos' ? 'selected' : ''}>Ambos</option>
      </select>
    </td>
    <td><button class="removeRow">✕</button></td>
  `;

if (resourcesTableBody) {
  resourcesTableBody.querySelectorAll('.removeRow').forEach(attachRemoveHandler);
}

function addResourceRow(name = '', current = '', max = '', recovery = 'longo') {
  if (!resourcesTableBody) return;
  const row = document.createElement('tr');
  row.innerHTML = resourceRowTemplate(name, current, max, recovery);
  resourcesTableBody.appendChild(row);
  attachRemoveHandler(row.querySelector('.removeRow'));
}

if (addResourceBtn) {
  addResourceBtn.addEventListener('click', () => {
    addResourceRow();
    scheduleSave();
  });
}

function applyRest(kinds) {
  if (!resourcesTableBody) return;
  resourcesTableBody.querySelectorAll('tr').forEach(tr => {
    const recoverySel = tr.querySelector('.res-recovery');
    const maxInput = tr.querySelector('.res-max');
    const currentInput = tr.querySelector('.res-current');
    if (!recoverySel || !maxInput || !currentInput) return;
    const recovery = recoverySel.value;
    if (kinds.includes(recovery) || recovery === 'ambos') {
      currentInput.value = maxInput.value;
    }
  });
  scheduleSave();
}

if (shortRestBtn) {
  shortRestBtn.addEventListener('click', () => applyRest(['curto']));
}
if (longRestBtn) {
  longRestBtn.addEventListener('click', async () => {
    applyRest(['curto', 'longo']);
    // Recupera espaços de magia gastos e restaura PV ao completar Descanso Longo
    if (slotsBody) {
      slotsBody.querySelectorAll('tr').forEach(tr => {
        const spentInput = tr.querySelectorAll('input')[1];
        if (spentInput) spentInput.value = 0;
      });
    }
    const hpCurrentEl = document.getElementById('hpCurrent');
    const hpMaxEl = document.getElementById('hpMax');
    if (hpCurrentEl && hpMaxEl) hpCurrentEl.value = hpMaxEl.value;

    // ---- Exaustão (regras 2024): Descanso Longo reduz 1 nível de Exaustão,
    // desde que o personagem tenha comido e bebido água durante o descanso. ----
    if (getExhaustionLevel() > 0) {
      const ateAndDrank = await customConfirm(
        'Você comeu e bebeu água durante este Descanso Longo? Isso é necessário (regras 2024) para reduzir 1 nível de Exaustão.',
        'Sim, reduzir Exaustão'
      );
      if (ateAndDrank) {
        reduceExhaustionByOne();
      }
    }

    scheduleSave();
  });
}

// ---------- Inventário ----------
export const inventoryTableBody = document.querySelector('#inventoryTable tbody');
const addInventoryBtn = document.getElementById('addInventoryRow');
const capacitySummary = document.getElementById('capacitySummary');

export const INVENTORY_CATEGORIES = ['Arma', 'Armadura', 'Ferramenta', 'Consumível', 'Tesouro', 'Item Mágico'];

export const inventoryRowTemplate = (item = '', category = 'Arma', qty = 1, weight = 0, notes = '') => `
    <td><input type="text" placeholder="Item" value="${safe(item)}"></td>
    <td>
      <select class="inv-category">
        ${INVENTORY_CATEGORIES.map(c => `<option value="${c}" ${c === category ? 'selected' : ''}>${c}</option>`).join('')}
      </select>
    </td>
    <td><input type="number" class="inv-qty" min="0" value="${safe(qty)}"></td>
    <td><input type="number" class="inv-weight" min="0" step="0.1" value="${safe(weight)}"></td>
    <td><input type="text" placeholder="Notas" value="${safe(notes)}"></td>
    <td><button class="removeRow">✕</button></td>
  `;

if (inventoryTableBody) {
  inventoryTableBody.querySelectorAll('.removeRow').forEach(attachRemoveHandler);
}

function addInventoryRow(item = '', category = 'Arma', qty = 1, weight = 0, notes = '') {
  if (!inventoryTableBody) return;
  const row = document.createElement('tr');
  row.innerHTML = inventoryRowTemplate(item, category, qty, weight, notes);
  inventoryTableBody.appendChild(row);
  attachRemoveHandler(row.querySelector('.removeRow'));
}

export function updateCapacity() {
  if (!capacitySummary || !inventoryTableBody) return;
  const strScoreEl = document.querySelector('[data-ability] .score');
  const strScore = parseInt(strScoreEl && strScoreEl.value, 10) || 10;
  const capacity = strScore * 7.5;
  let totalWeight = 0;
  inventoryTableBody.querySelectorAll('tr').forEach(tr => {
    const qtyEl = tr.querySelector('.inv-qty');
    const weightEl = tr.querySelector('.inv-weight');
    const qty = parseFloat(qtyEl && qtyEl.value) || 0;
    const weight = parseFloat(weightEl && weightEl.value) || 0;
    totalWeight += qty * weight;
  });
  capacitySummary.textContent = `Peso total: ${totalWeight.toFixed(1)} kg / Capacidade: ${capacity.toFixed(1)} kg`;
  capacitySummary.classList.toggle('over-capacity', totalWeight > capacity);
}

if (addInventoryBtn) {
  addInventoryBtn.addEventListener('click', () => {
    addInventoryRow();
    updateCapacity();
    scheduleSave();
  });
}

document.addEventListener('input', e => {
  if (e.target.closest('#inventoryTable') || e.target.matches('[data-ability] .score')) {
    updateCapacity();
  }
});

updateCapacity();
