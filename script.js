// ===== CaloriQ — Smart Calorie Tracker =====
// Vanilla JS with localStorage persistence

(function () {
  'use strict';

  // ===== Constants =====
  const STORAGE_KEY = 'caloriq_data';
  const DEFAULT_GOAL = 2000;
  const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snacks'];
  const RING_CIRCUMFERENCE = 2 * Math.PI * 85; // ~534.07

  // ===== State =====
  let currentDate = new Date();
  let selectedMeal = 'breakfast';

  // ===== DOM References =====
  const $ = (id) => document.getElementById(id);

  const dom = {
    // Date nav
    dateLabel: $('date-label'),
    dateFull: $('date-full'),
    btnPrevDay: $('btn-prev-day'),
    btnNextDay: $('btn-next-day'),

    // Progress
    ringFill: $('progress-ring-fill'),
    progressConsumed: $('progress-consumed'),
    progressGoal: $('progress-goal'),
    statRemaining: $('stat-remaining-value'),
    statConsumed: $('stat-consumed-value'),
    statEntries: $('stat-entries-value'),

    // Meal entries
    entriesBreakfast: $('entries-breakfast'),
    entriesLunch: $('entries-lunch'),
    entriesDinner: $('entries-dinner'),
    entriesSnacks: $('entries-snacks'),
    calBreakfast: $('cal-breakfast'),
    calLunch: $('cal-lunch'),
    calDinner: $('cal-dinner'),
    calSnacks: $('cal-snacks'),

    // Buttons
    btnAddEntry: $('btn-add-entry'),
    btnSettings: $('btn-settings'),

    // Add Entry Modal
    modalOverlay: $('modal-overlay'),
    modalTitle: $('modal-title'),
    btnModalClose: $('btn-modal-close'),
    formAddEntry: $('form-add-entry'),
    inputFoodName: $('input-food-name'),
    inputCalories: $('input-calories'),
    inputServing: $('input-serving'),
    mealSelector: $('meal-selector'),
    btnSubmitEntry: $('btn-submit-entry'),

    // Settings Modal
    settingsOverlay: $('settings-overlay'),
    btnSettingsClose: $('btn-settings-close'),
    formSettings: $('form-settings'),
    inputGoal: $('input-goal'),
    inputName: $('input-name'),
    btnClearData: $('btn-clear-data'),

    // Weekly
    weeklyBars: $('weekly-bars'),

    // Toast
    toast: $('toast'),
    toastMessage: $('toast-message'),
    toastIcon: $('toast-icon'),
  };

  // ===== Data Layer =====
  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {
      console.error('Failed to load data:', e);
    }
    return { goal: DEFAULT_GOAL, name: '', entries: {} };
  }

  function saveData(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('Failed to save data:', e);
    }
  }

  function getDateKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getEntriesForDate(data, dateKey) {
    return data.entries[dateKey] || [];
  }

  function addEntry(food, calories, serving, meal) {
    const data = loadData();
    const key = getDateKey(currentDate);
    if (!data.entries[key]) data.entries[key] = [];
    data.entries[key].push({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      food,
      calories: parseInt(calories, 10),
      serving: serving || '',
      meal,
      time: new Date().toISOString(),
    });
    saveData(data);
  }

  function deleteEntry(entryId) {
    const data = loadData();
    const key = getDateKey(currentDate);
    if (data.entries[key]) {
      data.entries[key] = data.entries[key].filter((e) => e.id !== entryId);
      if (data.entries[key].length === 0) delete data.entries[key];
      saveData(data);
    }
  }

  // ===== Date Helpers =====
  function isToday(date) {
    const today = new Date();
    return (
      date.getFullYear() === today.getFullYear() &&
      date.getMonth() === today.getMonth() &&
      date.getDate() === today.getDate()
    );
  }

  function isYesterday(date) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return (
      date.getFullYear() === yesterday.getFullYear() &&
      date.getMonth() === yesterday.getMonth() &&
      date.getDate() === yesterday.getDate()
    );
  }

  function isTomorrow(date) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return (
      date.getFullYear() === tomorrow.getFullYear() &&
      date.getMonth() === tomorrow.getMonth() &&
      date.getDate() === tomorrow.getDate()
    );
  }

  function formatDate(date) {
    return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
  }

  function getDateLabel(date) {
    if (isToday(date)) return 'Today';
    if (isYesterday(date)) return 'Yesterday';
    if (isTomorrow(date)) return 'Tomorrow';
    return DAYS_OF_WEEK[date.getDay()];
  }

  // ===== Render Functions =====
  function renderDateNav() {
    dom.dateLabel.textContent = getDateLabel(currentDate);
    dom.dateFull.textContent = formatDate(currentDate);
  }

  function renderProgress() {
    const data = loadData();
    const key = getDateKey(currentDate);
    const entries = getEntriesForDate(data, key);
    const totalCals = entries.reduce((sum, e) => sum + e.calories, 0);
    const goal = data.goal || DEFAULT_GOAL;
    const remaining = Math.max(0, goal - totalCals);
    const pct = Math.min(totalCals / goal, 1);

    // Animate numbers
    animateNumber(dom.progressConsumed, totalCals);
    dom.progressGoal.textContent = goal.toLocaleString();
    animateNumber(dom.statRemaining, remaining);
    animateNumber(dom.statConsumed, totalCals);
    dom.statEntries.textContent = entries.length;

    // Ring
    const offset = RING_CIRCUMFERENCE - pct * RING_CIRCUMFERENCE;
    dom.ringFill.style.strokeDashoffset = offset;

    // Change ring color when over goal
    if (totalCals > goal) {
      dom.ringFill.style.stroke = 'var(--accent-rose)';
      dom.ringFill.style.filter = 'drop-shadow(0 0 12px rgba(251,113,133,0.4))';
    } else {
      dom.ringFill.style.stroke = '';
      dom.ringFill.style.filter = '';
    }
  }

  function animateNumber(el, target) {
    const current = parseInt(el.textContent.replace(/,/g, ''), 10) || 0;
    if (current === target) return;

    const duration = 500;
    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      const value = Math.round(current + (target - current) * eased);
      el.textContent = value.toLocaleString();
      if (progress < 1) requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
  }

  function renderEntries() {
    const data = loadData();
    const key = getDateKey(currentDate);
    const entries = getEntriesForDate(data, key);

    MEAL_TYPES.forEach((meal) => {
      const list = dom[`entries${capitalize(meal)}`];
      const calLabel = dom[`cal${capitalize(meal)}`];
      const mealEntries = entries.filter((e) => e.meal === meal);
      const mealCals = mealEntries.reduce((sum, e) => sum + e.calories, 0);

      calLabel.textContent = `${mealCals.toLocaleString()} kcal`;
      list.innerHTML = '';

      mealEntries.forEach((entry, i) => {
        const li = document.createElement('li');
        li.className = 'entry-item';
        li.style.animationDelay = `${i * 0.05}s`;
        li.innerHTML = `
          <div class="entry-dot"></div>
          <div class="entry-info">
            <div class="entry-name">${escapeHtml(entry.food)}</div>
            ${entry.serving ? `<div class="entry-serving">${escapeHtml(entry.serving)}</div>` : ''}
          </div>
          <span class="entry-calories">${entry.calories.toLocaleString()} kcal</span>
          <button class="entry-delete" data-id="${entry.id}" title="Delete entry" aria-label="Delete ${escapeHtml(entry.food)}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        `;
        list.appendChild(li);
      });
    });
  }

  function renderWeekly() {
    const data = loadData();
    const goal = data.goal || DEFAULT_GOAL;
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0=Sun

    dom.weeklyBars.innerHTML = '';

    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - dayOfWeek + i);
      const key = getDateKey(d);
      const entries = getEntriesForDate(data, key);
      const total = entries.reduce((sum, e) => sum + e.calories, 0);
      const pct = Math.min((total / goal) * 100, 100);
      const isCurrentDay =
        d.getFullYear() === today.getFullYear() &&
        d.getMonth() === today.getMonth() &&
        d.getDate() === today.getDate();
      const isOver = total > goal;

      const wrapper = document.createElement('div');
      wrapper.className = 'weekly-bar-wrapper';
      wrapper.innerHTML = `
        <div class="weekly-bar-track">
          <div class="weekly-bar-fill ${isOver ? 'over-goal' : ''} ${isCurrentDay ? 'today' : ''}" style="height: ${total > 0 ? Math.max(pct, 4) : 0}%">
            ${total > 0 ? `<span class="weekly-bar-value">${total}</span>` : ''}
          </div>
        </div>
        <span class="weekly-bar-label ${isCurrentDay ? 'today' : ''}">${DAYS_OF_WEEK[i]}</span>
      `;
      dom.weeklyBars.appendChild(wrapper);
    }
  }

  function renderAll() {
    renderDateNav();
    renderProgress();
    renderEntries();
    renderWeekly();
  }

  // ===== Modal Helpers =====
  function openModal(overlay) {
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(overlay) {
    overlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  function openAddModal(meal) {
    selectedMeal = meal || 'breakfast';
    updateMealChips();
    dom.formAddEntry.reset();
    dom.modalTitle.textContent = 'Add Food Entry';
    openModal(dom.modalOverlay);
    setTimeout(() => dom.inputFoodName.focus(), 300);
  }

  function updateMealChips() {
    dom.mealSelector.querySelectorAll('.meal-chip').forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.meal === selectedMeal);
    });
  }

  // ===== Toast =====
  let toastTimeout = null;
  function showToast(message, isError) {
    dom.toastMessage.textContent = message;
    dom.toastIcon.textContent = isError ? '✕' : '✓';
    dom.toast.classList.toggle('error', !!isError);
    dom.toast.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => dom.toast.classList.remove('show'), 2500);
  }

  // ===== Utilities =====
  function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ===== Event Listeners =====
  function bindEvents() {
    // Date navigation
    dom.btnPrevDay.addEventListener('click', () => {
      currentDate.setDate(currentDate.getDate() - 1);
      renderAll();
    });

    dom.btnNextDay.addEventListener('click', () => {
      currentDate.setDate(currentDate.getDate() + 1);
      renderAll();
    });

    // Add entry modal
    dom.btnAddEntry.addEventListener('click', () => openAddModal('breakfast'));

    // Meal section add buttons
    document.querySelectorAll('.btn-meal-add').forEach((btn) => {
      btn.addEventListener('click', () => openAddModal(btn.dataset.meal));
    });

    // Close modals
    dom.btnModalClose.addEventListener('click', () => closeModal(dom.modalOverlay));
    dom.modalOverlay.addEventListener('click', (e) => {
      if (e.target === dom.modalOverlay) closeModal(dom.modalOverlay);
    });

    dom.btnSettingsClose.addEventListener('click', () => closeModal(dom.settingsOverlay));
    dom.settingsOverlay.addEventListener('click', (e) => {
      if (e.target === dom.settingsOverlay) closeModal(dom.settingsOverlay);
    });

    // Meal chip selector
    dom.mealSelector.addEventListener('click', (e) => {
      const chip = e.target.closest('.meal-chip');
      if (!chip) return;
      selectedMeal = chip.dataset.meal;
      updateMealChips();
    });

    // Submit entry
    dom.formAddEntry.addEventListener('submit', (e) => {
      e.preventDefault();
      const food = dom.inputFoodName.value.trim();
      const calories = dom.inputCalories.value;
      const serving = dom.inputServing.value.trim();

      if (!food || !calories) return;

      addEntry(food, calories, serving, selectedMeal);
      closeModal(dom.modalOverlay);
      renderAll();
      showToast(`${food} added to ${capitalize(selectedMeal)}`);
    });

    // Delete entry (delegated)
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.entry-delete');
      if (!btn) return;
      const item = btn.closest('.entry-item');
      const id = btn.dataset.id;

      item.classList.add('removing');
      setTimeout(() => {
        deleteEntry(id);
        renderAll();
        showToast('Entry removed');
      }, 300);
    });

    // Settings
    dom.btnSettings.addEventListener('click', () => {
      const data = loadData();
      dom.inputGoal.value = data.goal || DEFAULT_GOAL;
      dom.inputName.value = data.name || '';
      openModal(dom.settingsOverlay);
      setTimeout(() => dom.inputGoal.focus(), 300);
    });

    dom.formSettings.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = loadData();
      const newGoal = parseInt(dom.inputGoal.value, 10);
      if (newGoal && newGoal >= 500 && newGoal <= 10000) {
        data.goal = newGoal;
      }
      data.name = dom.inputName.value.trim();
      saveData(data);
      closeModal(dom.settingsOverlay);
      renderAll();
      showToast('Settings saved');
    });

    // Clear all data
    dom.btnClearData.addEventListener('click', () => {
      if (confirm('Are you sure you want to clear all data? This cannot be undone.')) {
        localStorage.removeItem(STORAGE_KEY);
        closeModal(dom.settingsOverlay);
        renderAll();
        showToast('All data cleared');
      }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeModal(dom.modalOverlay);
        closeModal(dom.settingsOverlay);
      }
    });
  }

  // ===== Initialize =====
  function init() {
    // Set ring circumference
    dom.ringFill.style.strokeDasharray = RING_CIRCUMFERENCE;
    dom.ringFill.style.strokeDashoffset = RING_CIRCUMFERENCE;

    bindEvents();
    renderAll();

    // Stagger animations on load
    setTimeout(() => renderProgress(), 300);
  }

  // Start when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
