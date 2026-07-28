// ============================================================
// reference.js — Aba de Referência de Classe & Magias: navegação
// por âncoras, adição/remoção de entradas customizadas (magias,
// condições, truques etc.) e remoção de entradas estáticas.
// ============================================================

import { escapeHtml, customConfirm, customAlert } from './ui.js';
import { scheduleSave } from './persistence.js';

// ---------- Navegação de referência ----------
const refNav = document.getElementById('refNav');
document.querySelectorAll('.ref-block').forEach(block => {
  const link = document.createElement('a');
  link.href = `#${block.id}`;
  link.textContent = block.dataset.group;
  refNav.appendChild(link);
});

// ---------- Busca na referência ----------
// Filtra as entradas (.entry) visíveis em toda a Referência de Classe & Magias
// por nome, tag ou qualquer trecho do texto, ignorando acentuação/maiúsculas.
// Blocos (.ref-block) sem nenhuma entrada visível também são ocultados, e o
// link correspondente em refNav fica esmaecido/desativado enquanto a busca
// não encontrar nada naquele grupo.
const refSearchInput = document.getElementById('refSearch');
const refNoResults = document.getElementById('refNoResults');
const refSearchCount = document.getElementById('refSearchCount');

function normalizeSearchText(str) {
  return (str || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function filterReferenceEntries() {
  if (!refSearchInput) return;
  const query = normalizeSearchText(refSearchInput.value.trim());
  let totalVisible = 0;
  let totalEntries = 0;

  document.querySelectorAll('.ref-block').forEach(block => {
    let visibleInBlock = 0;
    block.querySelectorAll('.entry').forEach(entry => {
      totalEntries += 1;
      const match = !query || normalizeSearchText(entry.textContent).includes(query);
      entry.classList.toggle('ref-hidden', !match);
      if (match) { visibleInBlock += 1; totalVisible += 1; }
    });
    const blockEmpty = Boolean(query) && visibleInBlock === 0;
    block.classList.toggle('ref-hidden', blockEmpty);

    const link = refNav.querySelector(`a[href="#${CSS.escape(block.id)}"]`);
    if (link) link.classList.toggle('ref-nav-empty', blockEmpty);
  });

  if (refNoResults) refNoResults.style.display = (query && totalVisible === 0) ? '' : 'none';
  if (refSearchCount) refSearchCount.textContent = query ? `${totalVisible} de ${totalEntries}` : '';
}

if (refSearchInput) {
  refSearchInput.addEventListener('input', filterReferenceEntries);
}

// ---------- Adicionar entradas de referência ----------
const refContent = document.getElementById('refContent');
const refGroupSelect = document.getElementById('refGroupSelect');
const refNewGroupField = document.getElementById('refNewGroupField');
const refNewGroupInput = document.getElementById('refNewGroup');
const refTitleInput = document.getElementById('refTitle');
const refTagInput = document.getElementById('refTag');
const refMetaInput = document.getElementById('refMeta');
const refDescriptionInput = document.getElementById('refDescription');
const addRefEntryBtn = document.getElementById('addRefEntryBtn');

// customRefEntries é mutado por referência (push/filter) — módulos externos
// (persistence.js) usam a mesma array via import, sem precisar reatribuí-la.
export let customRefEntries = [];

export function slugify(text) {
  return (text || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || `grupo-${Date.now()}`;
}

function generateEntryId() {
  return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ---------- Remover entradas de referência ----------
// removedEntryKeys precisa ser substituída por completo ao carregar uma ficha
// salva (loadState em persistence.js), então expomos um setter em vez de
// permitir reatribuição direta do binding importado (o que o ES modules proíbe).
let removedEntryKeys = [];
export function setRemovedEntryKeys(keys) {
  removedEntryKeys = keys || [];
}

function addEntryRemoveButton(entryEl, onConfirmedRemove) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'entry-remove';
  btn.title = 'Remover esta entrada da referência';
  btn.textContent = '✕';
  btn.addEventListener('click', async () => {
    const ok = await customConfirm('Remover esta entrada da Referência de Classe & Magias?');
    if (!ok) return;
    onConfirmedRemove();
    entryEl.remove();
    scheduleSave();
    filterReferenceEntries();
  });
  entryEl.appendChild(btn);
}

function keyForStaticEntry(entryEl) {
  const block = entryEl.closest('.ref-block');
  // Preferimos uma chave baseada no conteúdo (título da entrada) em vez da
  // posição dentro do bloco: chaves posicionais (bloco::índice) quebram
  // silenciosamente se uma atualização futura inserir ou reordenar entradas
  // estáticas na Referência, fazendo removedEntryKeys apagar a entrada errada
  // na próxima vez que a ficha carregar.
  const titleEl = entryEl.querySelector('h4, h5, .entry-title');
  const title = titleEl ? titleEl.textContent.trim() : '';
  if (title) {
    // Em caso raro de dois títulos idênticos no mesmo bloco, desempata pela
    // posição relativa apenas entre as entradas com esse título (ainda muito
    // mais estável do que indexar todas as entradas do bloco).
    const entriesWithSameTitle = Array.from(block.querySelectorAll(':scope > .entry')).filter(el => {
      const t = el.querySelector('h4, h5, .entry-title');
      return t && t.textContent.trim() === title;
    });
    const dupIdx = entriesWithSameTitle.indexOf(entryEl);
    return `${block.id}::${title}${dupIdx > 0 ? `#${dupIdx}` : ''}`;
  }
  // Sem título identificável: mantém o fallback posicional antigo.
  const siblingsEntries = Array.from(block.children).filter(c => c.classList.contains('entry'));
  const idx = siblingsEntries.indexOf(entryEl);
  return `${block.id}::idx${idx}`;
}

function initStaticEntryRemoveButtons() {
  document.querySelectorAll('.ref-block .entry').forEach(entryEl => {
    if (entryEl.dataset.customEntryId) return;
    const key = keyForStaticEntry(entryEl);
    entryEl.dataset.entryKey = key;
    addEntryRemoveButton(entryEl, () => {
      if (!removedEntryKeys.includes(key)) removedEntryKeys.push(key);
    });
  });
}
initStaticEntryRemoveButtons();

export function applyRemovedEntries() {
  removedEntryKeys.forEach(key => {
    const el = document.querySelector(`.ref-block .entry[data-entry-key="${CSS.escape(key)}"]`);
    if (el) el.remove();
  });
}

export function getRemovedEntryKeys() {
  return removedEntryKeys;
}

export function populateRefGroupSelect(selectValue) {
  if (!refGroupSelect) return;
  const groups = Array.from(document.querySelectorAll('.ref-block')).map(b => b.dataset.group);
  const keep = selectValue || refGroupSelect.value;
  refGroupSelect.innerHTML = groups.map(g => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join('')
    + '<option value="__new__">+ Nova categoria...</option>';
  if (groups.includes(keep)) refGroupSelect.value = keep;
}

// "Condições" deve permanecer sempre como a última categoria da referência,
// não importa quantas categorias novas sejam criadas depois dela.
const CONDITIONS_GROUP_NAME = 'Condições';

function getConditionsBlock() {
  return Array.from(document.querySelectorAll('.ref-block')).find(b => b.dataset.group === CONDITIONS_GROUP_NAME);
}

function getConditionsNavLink() {
  const block = getConditionsBlock();
  return block ? refNav.querySelector(`a[href="#${CSS.escape(block.id)}"]`) : null;
}

function ensureRefBlock(groupName) {
  let block = Array.from(document.querySelectorAll('.ref-block')).find(b => b.dataset.group === groupName);
  if (block) return block;
  const id = slugify(groupName);
  block = document.createElement('article');
  block.className = 'ref-block';
  block.dataset.group = groupName;
  block.id = id;
  block.innerHTML = `<h3 class="group-title">${escapeHtml(groupName)}</h3>`;

  const conditionsBlock = (groupName === CONDITIONS_GROUP_NAME) ? null : getConditionsBlock();
  if (conditionsBlock) {
    refContent.insertBefore(block, conditionsBlock);
  } else {
    refContent.appendChild(block);
  }

  const link = document.createElement('a');
  link.href = `#${id}`;
  link.textContent = groupName;

  const conditionsLink = (groupName === CONDITIONS_GROUP_NAME) ? null : getConditionsNavLink();
  if (conditionsLink) {
    refNav.insertBefore(link, conditionsLink);
  } else {
    refNav.appendChild(link);
  }
  return block;
}

export function renderRefEntry(entry) {
  const block = ensureRefBlock(entry.group);
  const div = document.createElement('div');
  div.className = 'entry custom-entry';
  div.dataset.customEntryId = entry.id;
  div.innerHTML = `
    <h4>${escapeHtml(entry.title)}${entry.tag ? ` <span class="tag">${escapeHtml(entry.tag)}</span>` : ''}</h4>
    ${entry.meta ? `<p class="meta">${escapeHtml(entry.meta)}</p>` : ''}
    <p>${escapeHtml(entry.description)}</p>
  `;
  addEntryRemoveButton(div, () => {
    customRefEntries = customRefEntries.filter(e => e.id !== entry.id);
  });
  block.appendChild(div);
  filterReferenceEntries();
}

export function addCustomRefEntry(entry) {
  customRefEntries.push(entry);
  renderRefEntry(entry);
}

// Remove todas as entradas customizadas da tela e esvazia o array (mantendo
// a mesma referência, já que outros módulos a importam por binding ao vivo).
// Usado ao criar um personagem novo, para não herdar entradas customizadas
// do personagem anterior.
export function clearCustomRefEntries() {
  document.querySelectorAll('.ref-block .entry.custom-entry').forEach(el => el.remove());
  customRefEntries.length = 0;
  populateRefGroupSelect();
  filterReferenceEntries();
}

if (refGroupSelect) {
  populateRefGroupSelect();
  refGroupSelect.addEventListener('change', () => {
    refNewGroupField.style.display = (refGroupSelect.value === '__new__') ? '' : 'none';
  });
}

if (addRefEntryBtn) {
  addRefEntryBtn.addEventListener('click', async () => {
    const isNew = refGroupSelect.value === '__new__';
    const group = (isNew ? refNewGroupInput.value : refGroupSelect.value).trim();
    const title = refTitleInput.value.trim();
    const description = refDescriptionInput.value.trim();
    if (!group || !title || !description) {
      await customAlert('Preencha ao menos Categoria, Título e Descrição.');
      return;
    }
    const entry = {
      id: generateEntryId(),
      group,
      title,
      tag: refTagInput.value.trim(),
      meta: refMetaInput.value.trim(),
      description,
    };
    customRefEntries.push(entry);
    renderRefEntry(entry);
    populateRefGroupSelect(group);
    refNewGroupField.style.display = 'none';
    refTitleInput.value = '';
    refTagInput.value = '';
    refMetaInput.value = '';
    refDescriptionInput.value = '';
    refNewGroupInput.value = '';
    refTitleInput.focus();
    scheduleSave();
  });
}

// Exposto para persistence.js restaurar a visibilidade do campo "Nova categoria"
// depois de aplicar os valores salvos de refGroupSelect.
export function syncNewGroupFieldVisibility() {
  if (refGroupSelect && refNewGroupField) {
    refNewGroupField.style.display = (refGroupSelect.value === '__new__') ? '' : 'none';
  }
}
