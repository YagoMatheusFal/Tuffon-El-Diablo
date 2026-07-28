// ============================================================
// ui.js — Elementos de interface transversais: modal de
// confirmação, modo escuro, inspiração heroica, concentração,
// grade de condições, rolador de dados e utilitários de escape
// de HTML usados pelos templates de linha.
// ============================================================

import { CONDITIONS, ABILITIES } from './calc.js';
import { scheduleSave } from './persistence.js';

// ---------- Utilitários de escape HTML ----------
export function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// Wrapper de escapeHtml que aceita qualquer tipo (undefined, número, etc.)
// e sempre devolve uma string segura para uso em atributos/innerHTML.
// Usado nos templates de linha (recursos, inventário) que interpolam
// valores diretamente em innerHTML — defesa em profundidade, mesmo que
// hoje esses templates só sejam chamados com valores vazios.
export function safe(value) {
  return escapeHtml(value === undefined || value === null ? '' : String(value));
}

// ---------- Condições (grade de toggles) ----------
const conditionsGrid = document.getElementById('conditionsGrid');
if (conditionsGrid) {
  CONDITIONS.forEach((cond, i) => {
    const id = `condition_${i}`;
    const label = document.createElement('label');
    label.className = 'condition-chip';
    label.setAttribute('for', id);
    label.innerHTML = `<input type="checkbox" id="${id}"><span>${cond}</span>`;
    conditionsGrid.appendChild(label);
  });
  conditionsGrid.querySelectorAll('input[type="checkbox"]').forEach(cb => {
    const chip = cb.closest('.condition-chip');
    const sync = () => chip.classList.toggle('active', cb.checked);
    cb.addEventListener('change', () => { sync(); scheduleSave(); });
    sync();
  });
}

// ---------- Modo Escuro ----------
const darkModeToggle = document.getElementById('darkModeToggle');
const DARK_MODE_KEY = 'ficha-dark-mode';

function applyDarkMode(on) {
  document.body.classList.toggle('dark', on);
  if (darkModeToggle) darkModeToggle.textContent = on ? '☀️ Modo Claro' : '🌙 Modo Escuro';
}

if (darkModeToggle) {
  applyDarkMode(localStorage.getItem(DARK_MODE_KEY) === '1');
  darkModeToggle.addEventListener('click', () => {
    const on = !document.body.classList.contains('dark');
    applyDarkMode(on);
    localStorage.setItem(DARK_MODE_KEY, on ? '1' : '0');
  });
}

// ---------- Inspiração Heroica (regras 2024) ----------
const heroicInspirationInput = document.getElementById('heroicInspiration');
if (heroicInspirationInput) {
  const chip = heroicInspirationInput.closest('.condition-chip');
  const sync = () => chip.classList.toggle('active', heroicInspirationInput.checked);
  heroicInspirationInput.addEventListener('change', () => { sync(); scheduleSave(); });
  sync();
}

// ---------- Rastreio de Concentração ----------
const concentrationActiveInput = document.getElementById('concentrationActive');
const concentrationSpellInput = document.getElementById('concentrationSpell');
const concentrationBadge = document.getElementById('concentrationBadge');

export function syncConcentration() {
  if (!concentrationActiveInput) return;
  const chip = concentrationActiveInput.closest('.condition-chip');
  const active = concentrationActiveInput.checked;
  if (chip) chip.classList.toggle('active', active);
  if (concentrationBadge) {
    const spellName = (concentrationSpellInput && concentrationSpellInput.value.trim()) || 'magia';
    concentrationBadge.textContent = `◈ Concentrando: ${spellName}`;
    concentrationBadge.style.display = active ? 'inline-block' : 'none';
  }
}

if (concentrationActiveInput) {
  concentrationActiveInput.addEventListener('change', () => { syncConcentration(); scheduleSave(); });
}
if (concentrationSpellInput) {
  concentrationSpellInput.addEventListener('input', syncConcentration);
}
syncConcentration();

// ---------- Modal de confirmação customizado (substitui confirm() nativo) ----------
// window.confirm() abre um diálogo do sistema operacional. Em Electron, ao fechar
// esse diálogo, a janela às vezes não recupera o foco de clique corretamente,
// deixando a página "travada" (sem reagir a cliques) logo em seguida. Por isso
// usamos um modal próprio, feito de HTML/CSS, que nunca sai do contexto da página.
const customConfirmOverlay = document.getElementById('customConfirmOverlay');
const customConfirmMessage = document.getElementById('customConfirmMessage');
const customConfirmOkBtn = document.getElementById('customConfirmOk');
const customConfirmCancelBtn = document.getElementById('customConfirmCancel');

export function customConfirm(message, okLabel = 'Remover') {
  return new Promise(resolve => {
    if (!customConfirmOverlay) { resolve(window.confirm(message)); return; }
    customConfirmMessage.textContent = message;
    if (customConfirmOkBtn) customConfirmOkBtn.textContent = okLabel;
    customConfirmOverlay.style.display = 'flex';

    const cleanup = (result) => {
      customConfirmOverlay.style.display = 'none';
      customConfirmOkBtn.removeEventListener('click', onOk);
      customConfirmCancelBtn.removeEventListener('click', onCancel);
      customConfirmOverlay.removeEventListener('click', onOverlayClick);
      document.removeEventListener('keydown', onKeydown);
      resolve(result);
    };
    const onOk = () => cleanup(true);
    const onCancel = () => cleanup(false);
    const onOverlayClick = (e) => { if (e.target === customConfirmOverlay) cleanup(false); };
    const onKeydown = (e) => { if (e.key === 'Escape') cleanup(false); };

    customConfirmOkBtn.addEventListener('click', onOk);
    customConfirmCancelBtn.addEventListener('click', onCancel);
    customConfirmOverlay.addEventListener('click', onOverlayClick);
    document.addEventListener('keydown', onKeydown);
    customConfirmOkBtn.focus();
  });
}

// ---------- Modal de aviso customizado (substitui alert() nativo) ----------
// Mesmo motivo do customConfirm: um alert() nativo é um diálogo do sistema
// operacional e pode deixar a janela do Electron destravada/sem foco depois
// de fechado. Reaproveita o overlay do customConfirm, mas escondendo o botão
// "Cancelar" (um aviso só tem uma saída: OK).
export function customAlert(message, okLabel = 'OK') {
  return new Promise(resolve => {
    if (!customConfirmOverlay) { window.alert(message); resolve(); return; }
    customConfirmMessage.textContent = message;
    if (customConfirmOkBtn) customConfirmOkBtn.textContent = okLabel;
    if (customConfirmCancelBtn) customConfirmCancelBtn.style.display = 'none';
    customConfirmOverlay.style.display = 'flex';

    const cleanup = () => {
      customConfirmOverlay.style.display = 'none';
      if (customConfirmCancelBtn) customConfirmCancelBtn.style.display = '';
      customConfirmOkBtn.removeEventListener('click', onOk);
      customConfirmOverlay.removeEventListener('click', onOverlayClick);
      document.removeEventListener('keydown', onKeydown);
      resolve();
    };
    const onOk = () => cleanup();
    const onOverlayClick = (e) => { if (e.target === customConfirmOverlay) cleanup(); };
    const onKeydown = (e) => { if (e.key === 'Escape' || e.key === 'Enter') cleanup(); };

    customConfirmOkBtn.addEventListener('click', onOk);
    customConfirmOverlay.addEventListener('click', onOverlayClick);
    document.addEventListener('keydown', onKeydown);
    customConfirmOkBtn.focus();
  });
}

// ---------- Modal de prompt customizado (substitui prompt() nativo) ----------
// Mesma motivação do customConfirm acima: window.prompt() é um diálogo do
// sistema operacional e pode deixar a janela do Electron sem responder a
// cliques ao ser fechado. Usado para nomear/renomear personagens.
const customPromptOverlay = document.getElementById('customPromptOverlay');
const customPromptMessage = document.getElementById('customPromptMessage');
const customPromptInput = document.getElementById('customPromptInput');
const customPromptOkBtn = document.getElementById('customPromptOk');
const customPromptCancelBtn = document.getElementById('customPromptCancel');

export function customPrompt(message, defaultValue = '') {
  return new Promise(resolve => {
    if (!customPromptOverlay) { resolve(window.prompt(message, defaultValue)); return; }
    customPromptMessage.textContent = message;
    customPromptInput.value = defaultValue;
    customPromptOverlay.style.display = 'flex';

    const cleanup = (result) => {
      customPromptOverlay.style.display = 'none';
      customPromptOkBtn.removeEventListener('click', onOk);
      customPromptCancelBtn.removeEventListener('click', onCancel);
      customPromptOverlay.removeEventListener('click', onOverlayClick);
      customPromptInput.removeEventListener('keydown', onKeydown);
      resolve(result);
    };
    const onOk = () => cleanup(customPromptInput.value);
    const onCancel = () => cleanup(null);
    const onOverlayClick = (e) => { if (e.target === customPromptOverlay) cleanup(null); };
    const onKeydown = (e) => {
      if (e.key === 'Enter') { e.preventDefault(); onOk(); }
      if (e.key === 'Escape') { e.preventDefault(); onCancel(); }
    };

    customPromptOkBtn.addEventListener('click', onOk);
    customPromptCancelBtn.addEventListener('click', onCancel);
    customPromptOverlay.addEventListener('click', onOverlayClick);
    customPromptInput.addEventListener('keydown', onKeydown);
    customPromptInput.focus();
    customPromptInput.select();
  });
}

// ---------- Rolador de dados (clique para rolar 1d20 + modificador) ----------
// Shift+clique = vantagem (rola 2d20, usa o maior). Ctrl/Cmd+clique =
// desvantagem (rola 2d20, usa o menor).
const diceToast = document.getElementById('diceToast');
const initInput = document.getElementById('init');

// ---------- Histórico de rolagens (últimas 10) ----------
const ROLL_HISTORY_LIMIT = 10;
let rollHistory = [];
const rollHistoryList = document.getElementById('rollHistoryList');
const rollHistoryPanel = document.getElementById('rollHistoryPanel');
const rollHistoryToggle = document.getElementById('rollHistoryToggle');

function addRollToHistory(text, kind) {
  rollHistory.unshift({ text, kind });
  if (rollHistory.length > ROLL_HISTORY_LIMIT) rollHistory.length = ROLL_HISTORY_LIMIT;
  if (!rollHistoryList) return;
  rollHistoryList.innerHTML = rollHistory
    .map(r => `<li class="${r.kind || ''}">${safe(r.text)}</li>`)
    .join('');
}

if (rollHistoryToggle && rollHistoryPanel) {
  rollHistoryToggle.addEventListener('click', () => {
    const collapsed = rollHistoryPanel.classList.toggle('collapsed');
    rollHistoryToggle.textContent = collapsed ? 'Mostrar' : 'Ocultar';
    rollHistoryToggle.setAttribute('aria-expanded', String(!collapsed));
  });
}

// mode: 'normal' | 'adv' (vantagem) | 'dis' (desvantagem)
function rollD20(modifier, label, mode = 'normal') {
  let raw, other = null;
  if (mode === 'normal') {
    raw = 1 + Math.floor(Math.random() * 20);
  } else {
    const a = 1 + Math.floor(Math.random() * 20);
    const b = 1 + Math.floor(Math.random() * 20);
    raw = mode === 'adv' ? Math.max(a, b) : Math.min(a, b);
    other = mode === 'adv' ? Math.min(a, b) : Math.max(a, b);
  }
  const total = raw + modifier;
  const modeSuffix = mode === 'adv' ? ' (vantagem)' : mode === 'dis' ? ' (desvantagem)' : '';
  const rawText = other !== null ? `${raw} — descartado ${other}` : `${raw}`;
  const text = `${label}${modeSuffix}: d20 (${rawText}) ${formatModLocal(modifier)} = ${total}`;

  let kind = '';
  if (raw === 20) kind = 'crit';
  if (raw === 1) kind = 'fail';

  if (diceToast) {
    diceToast.textContent = text;
    diceToast.classList.remove('crit', 'fail');
    if (kind) diceToast.classList.add(kind);
    diceToast.classList.add('show');
    clearTimeout(rollD20._t);
    rollD20._t = setTimeout(() => diceToast.classList.remove('show'), 3200);
  }

  addRollToHistory(text, kind);
}

// Formatação local do modificador (evita import cruzado só por isso).
function formatModLocal(mod) {
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

function modeFromEvent(e) {
  if (e.shiftKey) return 'adv';
  if (e.ctrlKey || e.metaKey) return 'dis';
  return 'normal';
}

document.addEventListener('click', (e) => {
  const mode = modeFromEvent(e);
  const abilityRow = e.target.closest('[data-ability]');
  if (abilityRow && e.target.matches('[data-mod]')) {
    const mod = parseInt(e.target.textContent, 10) || 0;
    const ability = abilityRow.querySelector('.ability-name').textContent;
    rollD20(mod, `Teste de ${ability}`, mode);
    return;
  }

  const saveCell = e.target.closest('#savesTable .mod');
  if (saveCell) {
    const mod = parseInt(saveCell.textContent, 10) || 0;
    const ability = saveCell.closest('tr').querySelector('.ability-name').textContent;
    rollD20(mod, `Resistência de ${ability}`, mode);
    return;
  }

  const skillCell = e.target.closest('#skillsTable .mod');
  if (skillCell) {
    const mod = parseInt(skillCell.textContent, 10) || 0;
    const skillName = skillCell.closest('tr').children[0].textContent;
    rollD20(mod, skillName, mode);
    return;
  }

  if (e.target === initInput) {
    const mod = parseInt(initInput.value, 10) || 0;
    rollD20(mod, 'Iniciativa', mode);
  }
});



// Os elementos de rolagem acima ([data-mod], células .mod) agora têm
// role="button" e tabindex="0" (ver index.html/calc.js) para uso por teclado
// e leitores de tela; como são <span>/<td> (não <button>), o navegador não
// ativa clique automaticamente com Enter/Espaço, então fazemos isso aqui,
// disparando um "click" sintético que passa pelo delegate acima.
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const target = e.target;
  if (target && target.getAttribute && target.getAttribute('role') === 'button' &&
      (target.matches('[data-mod]') || target.matches('#savesTable .mod') || target.matches('#skillsTable .mod'))) {
    e.preventDefault();
    target.click();
  }
});

// ---------- Atalhos de teclado para rolagens comuns ----------
// "I" rola Iniciativa. "1".."6" rolam o Teste de Resistência de
// FOR/DES/CON/INT/SAB/CAR (na mesma ordem em que aparecem na tabela de
// Testes de Resistência). Ignorados enquanto o foco estiver em um campo de
// texto/número/select/textarea, para não atrapalhar a digitação normal, e
// também enquanto um modal (confirmação, prompt) estiver aberto.
function isTypingInField(target) {
  if (!target) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

function isAnyModalOpen() {
  return [customConfirmOverlay, customPromptOverlay].some(el => el && el.style.display !== 'none');
}

document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (isTypingInField(e.target) || isAnyModalOpen()) return;

  if (e.key.toLowerCase() === 'i') {
    e.preventDefault();
    const mod = parseInt(initInput && initInput.value, 10) || 0;
    rollD20(mod, 'Iniciativa');
    return;
  }

  const digit = parseInt(e.key, 10);
  if (digit >= 1 && digit <= 6) {
    const ability = ABILITIES[digit - 1];
    const bonusEl = document.getElementById(`saveBonus_${ability}`);
    if (bonusEl) {
      e.preventDefault();
      const mod = parseInt(bonusEl.textContent, 10) || 0;
      rollD20(mod, `Resistência de ${ability}`);
    }
  }
});
