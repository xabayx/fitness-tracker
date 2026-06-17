/* ==============================================
   FitForge — app.js
   Complete workout tracker logic
   ============================================== */

// ─── State ────────────────────────────────────
const State = {
  routine: null,          // loaded from JSON
  currentView: 'today',
  today: {
    date: todayStr(),
    sessionKey: null,
    log: {},              // exerciseId → [{weight,reps,rir,done,notes}]
    startTime: null,
    elapsed: 0,
    timerInterval: null,
    activeSuperserie: null,
  },
  restTimer: { active: false, remaining: 0, total: 0, interval: null },
  exerciseTimers: {},     // superserie+exercise → {start, elapsed}
  settings: loadSettings(),
  charts: { volumeChart: null, progressChart: null, splitChart: null },
};

// ─── Constants ───────────────────────────────
const SESSION_COLORS = {
  push: '#C0392B', pull: '#1565C0', legs: '#2E7D52', cardio: '#7B1FA2', rest: '#888'
};
const SESSION_EMOJIS = { push: '💪', pull: '🏋️', legs: '🦵', cardio: '🏃', rest: '😴' };

// ─── Boot ─────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  applyTheme(State.settings.theme);
  await loadRoutine();
  initNav();
  renderToday();
  renderWeekStrip();
  initRestTimer();
  initSessionTimer();
  updateProfileView();
  renderRoutinesView();
  renderHistoryView();
  updateDashboard();
  renderSettingsView();
  setInterval(() => renderWeekStrip(), 60000);
});

// ─── Data loading ─────────────────────────────
async function loadRoutine() {
  try {
    const res = await fetch('./data/routine.json');
    if (!res.ok) throw new Error('fetch failed');
    State.routine = await res.json();
  } catch (e) {
    // Fallback: try localStorage override
    const saved = localStorage.getItem('ft_routine_override');
    if (saved) {
      State.routine = JSON.parse(saved);
      showToast('Usando rutina guardada localmente', 'info');
    } else {
      showToast('Error cargando routine.json — abre con un servidor local o GitHub Pages', 'error');
      State.routine = null;
    }
  }
  if (State.routine) {
    State.today.sessionKey = getTodaySessionKey();
  }
}

// ─── Utilities ───────────────────────────────
function todayStr() {
  return new Date().toISOString().slice(0, 10);
}
function formatDate(str) {
  const d = new Date(str + 'T00:00:00');
  return d.toLocaleDateString('es-DE', { weekday: 'short', day: 'numeric', month: 'short' });
}
function formatDuration(secs) {
  const m = Math.floor(secs / 60), s = secs % 60;
  return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}
function loadSettings() {
  const def = {
    theme: 'dark',
    audioEnabled: true,
    audioVolume: 0.5,
    restDuration: 90,
    playlists: [],
    userName: '',
  };
  const saved = localStorage.getItem('ft_settings');
  return saved ? { ...def, ...JSON.parse(saved) } : def;
}
function saveSettings() {
  localStorage.setItem('ft_settings', JSON.stringify(State.settings));
}
function getLog() {
  const all = localStorage.getItem('ft_logs');
  return all ? JSON.parse(all) : {};
}
function saveLog(logs) {
  localStorage.setItem('ft_logs', JSON.stringify(logs));
}
function getTodaySessionKey() {
  if (!State.routine) return 'rest';
  const dow = new Date().getDay(); // 0=Sun
  const map = { 0: 6, 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5 };
  const idx = map[dow];
  return State.routine.weekly_schedule[idx]?.session_key || 'rest';
}
function getCurrentPhase() {
  if (!State.routine) return null;
  const start = new Date(State.routine.profile.training_start);
  const now = new Date();
  const weeks = Math.floor((now - start) / (7 * 86400000)) + 1;
  for (const p of State.routine.phases) {
    if (weeks >= p.weeks[0] && weeks <= p.weeks[1]) return p;
  }
  return State.routine.phases[State.routine.profile.current_phase - 1];
}
function getRoutineByKey(key) {
  if (!State.routine) return null;
  return State.routine.routines.find(r => r.id === key) || null;
}

// ─── Theme ────────────────────────────────────
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('themeToggle');
  if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
}
window.toggleTheme = function () {
  State.settings.theme = State.settings.theme === 'dark' ? 'light' : 'dark';
  applyTheme(State.settings.theme);
  saveSettings();
};

// ─── Navigation ───────────────────────────────
function initNav() {
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const view = tab.dataset.view;
      switchView(view);
    });
  });
}
function switchView(view) {
  State.currentView = view;
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  const el = document.getElementById('view-' + view);
  const tab = document.querySelector(`.nav-tab[data-view="${view}"]`);
  if (el) el.classList.add('active');
  if (tab) tab.classList.add('active');

  if (view === 'stats') { setTimeout(renderCharts, 100); }
  if (view === 'history') { renderHistoryView(); }
  if (view === 'dashboard') { updateDashboard(); }
  // New modules
  if (view === 'measurements' || view === 'nutrition' || view === 'onboarding') {
    if (window.onModuleView) window.onModuleView(view);
  }
}

// ─── Week Strip ───────────────────────────────
function renderWeekStrip() {
  const container = document.getElementById('weekStrip');
  if (!container || !State.routine) return;
  const today = new Date();
  const todayDateStr = todayStr();
  const logs = getLog();
  container.innerHTML = '';

  for (let i = -3; i <= 6; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const ds = d.toISOString().slice(0, 10);
    const dow = d.getDay();
    const map = { 0: 6, 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5 };
    const sessKey = State.routine.weekly_schedule[map[dow]]?.session_key || 'rest';
    const isToday = ds === todayDateStr;
    const isLogged = !!logs[ds];
    const pill = document.createElement('div');
    pill.className = `day-pill${isToday ? ' today' : ''}${isLogged ? ' logged' : ''}`;
    pill.innerHTML = `
      <div class="day-name">${d.toLocaleDateString('es-DE',{weekday:'short'}).toUpperCase()}</div>
      <div class="day-num">${d.getDate()}</div>
      <div class="day-type">${SESSION_EMOJIS[sessKey] || ''} ${sessKey.toUpperCase()}</div>
    `;
    pill.addEventListener('click', () => {
      if (isToday) switchView('today');
      else { switchView('history'); filterHistoryByDate(ds); }
    });
    container.appendChild(pill);
    if (isToday) setTimeout(() => pill.scrollIntoView({ inline: 'center', behavior: 'smooth' }), 100);
  }
}

// ─── TODAY VIEW ───────────────────────────────
function renderToday() {
  const container = document.getElementById('todayContent');
  if (!container) return;
  if (!State.routine) { container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">⚠️</div><p>No se pudo cargar la rutina. Usa un servidor local.</p></div>'; return; }

  const key = State.today.sessionKey;
  const phase = getCurrentPhase();
  const routine = getRoutineByKey(key);

  // Header
  const headerEl = document.getElementById('todayHeader');
  if (headerEl) {
    const colorVar = `var(--${key}-color, var(--accent))`;
    headerEl.innerHTML = `
      <div>
        <div class="today-date-label">${new Date().toLocaleDateString('es-DE', {weekday:'long', day:'numeric', month:'long', year:'numeric'})}</div>
        <div class="page-title" style="margin-top:4px">${SESSION_EMOJIS[key] || ''} ${routine ? routine.name : 'Descanso'}</div>
        ${routine ? `<div class="text-sm text-muted mt-1">${routine.full_name}</div>` : ''}
      </div>
      <div class="flex gap-2 items-center flex-wrap">
        ${phase ? `<span class="badge badge-accent">Fase ${phase.id}: ${phase.name}</span>` : ''}
        ${phase ? `<span class="badge" style="background:var(--surface);color:var(--text-muted)">${phase.kcal} kcal · ${phase.protein_g}g proteína</span>` : ''}
      </div>
    `;
  }

  if (!routine || key === 'rest') {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">😴</div>
        <div class="empty-state-title">Día de descanso</div>
        <div class="empty-state-text">Recuperación activa. Haz la rutina postural de 8 min si quieres.</div>
      </div>
      <div id="posturalSection"></div>
    `;
    renderPosturalRoutine(document.getElementById('posturalSection'));
    return;
  }

  // Session timer
  const timerHTML = `
    <div class="card card-sm flex items-center justify-between mb-4" id="sessionTimerCard">
      <div class="flex items-center gap-3">
        <div>
          <div class="text-xs text-muted">Duración sesión</div>
          <div class="font-mono font-bold" id="sessionTimerDisplay" style="font-size:22px">00:00</div>
        </div>
      </div>
      <div class="flex gap-2">
        <button class="btn btn-sm btn-secondary" id="startSessionBtn" onclick="startSession()">▶ Iniciar</button>
        <button class="btn btn-sm btn-secondary hidden" id="pauseSessionBtn" onclick="pauseSession()">⏸ Pausar</button>
        <button class="btn btn-sm btn-secondary hidden" id="finishSessionBtn" onclick="finishSession()">✓ Terminar</button>
      </div>
    </div>
  `;

  // Warmup
  const warmupHTML = renderWarmupHTML(routine.warmup);

  // Superseries
  let superseriesHTML = '';
  for (const ss of routine.superseries) {
    superseriesHTML += renderSuperserieHTML(ss, key);
  }

  container.innerHTML = timerHTML + warmupHTML + superseriesHTML;

  // Load existing log data into inputs
  loadLogIntoInputs();
}

function renderWarmupHTML(warmup) {
  if (!warmup || warmup.length === 0) return '';
  let rows = warmup.map((ex, i) => {
    if (ex.duration_sec) {
      return `
        <tr>
          <td class="text-sm" style="padding:8px 4px;font-weight:600">${ex.name}</td>
          <td class="text-sm text-muted" style="padding:8px 4px">${ex.notes || ''}</td>
          <td style="padding:8px 4px">
            <button class="btn btn-sm btn-secondary" onclick="startCountdown(${ex.duration_sec}, 'warmup-${i}', this)">
              ⏱ ${ex.duration_sec}s
            </button>
          </td>
        </tr>`;
    } else {
      return `
        <tr>
          <td class="text-sm" style="padding:8px 4px;font-weight:600">${ex.name}</td>
          <td class="text-sm text-muted" style="padding:8px 4px">${ex.sets}×${ex.reps} — ${ex.notes || ''}</td>
          <td style="padding:8px 4px"><span class="badge badge-green">✓</span></td>
        </tr>`;
    }
  }).join('');

  return `
    <div class="card mb-4" style="border-color:var(--accent);border-left:3px solid var(--accent)">
      <div class="flex items-center justify-between mb-3">
        <div class="font-bold" style="font-size:15px">🔥 Calentamiento</div>
        <span class="text-xs text-muted">Completa antes de las series principales</span>
      </div>
      <table style="width:100%;border-collapse:collapse">
        <thead>
          <tr>
            <th class="text-xs text-muted" style="text-align:left;padding:4px 4px;border-bottom:1px solid var(--border)">Ejercicio</th>
            <th class="text-xs text-muted" style="text-align:left;padding:4px 4px;border-bottom:1px solid var(--border)">Instrucción</th>
            <th class="text-xs text-muted" style="padding:4px 4px;border-bottom:1px solid var(--border)">Timer</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

function renderSuperserieHTML(ss, routineKey) {
  const exCount = ss.exercises.length;
  const exHTML = ss.exercises.map(ex => renderExerciseHTML(ex, ss.id, routineKey)).join('');

  return `
    <div class="superserie-block" id="ss-${ss.id}">
      <div class="superserie-header">
        <div>
          <div class="superserie-label">${ss.label}</div>
          ${exCount > 1 ? `<div class="superserie-meta">${exCount} ejercicios · sin descanso entre ellos · ${ss.rest_after_set_sec}s entre series</div>` : ''}
          ${ss.tip ? `<div class="text-xs" style="color:var(--accent);margin-top:3px">💡 ${ss.tip}</div>` : ''}
        </div>
        <div class="flex gap-2 items-center">
          <button class="btn btn-ghost btn-sm" onclick="startSuperseriTimer('${ss.id}', this)" title="Cronometrar esta superserie">
            ⏱
          </button>
          <span class="text-xs font-mono text-muted" id="ss-timer-${ss.id}" style="min-width:42px"></span>
        </div>
      </div>
      ${exHTML}
    </div>`;
}

function renderExerciseHTML(ex, ssId, routineKey) {
  const logKey = `${routineKey}_${ex.id}`;
  const savedLog = State.today.log[logKey] || [];

  // Generate sets rows
  const setCount = savedLog.length > 0 ? savedLog.length : ex.target_sets;
  let setsRows = '';
  for (let i = 0; i < setCount; i++) {
    setsRows += renderSetRow(ex, i, savedLog[i] || null, logKey, ssId, routineKey);
  }

  // Weight hint
  let weightHint = '';
  if (ex.default_weight_kg !== null) {
    weightHint = `<span class="badge badge-accent" style="font-size:10px">Referencia: ${ex.default_weight_kg}kg</span>`;
    if (ex.suggested_range_kg) {
      weightHint += ` <span class="text-xs text-muted">(rango: ${ex.suggested_range_kg[0]}–${ex.suggested_range_kg[1]}kg)</span>`;
    }
  }

  // External links
  const mwLink = ex.musclewiki_slug
    ? `<a href="https://musclewiki.com/${ex.musclewiki_slug}" target="_blank" class="exercise-link-btn musclewiki" title="Ver en MuscleWiki">🦾 Wiki</a>`
    : '';
  const ttLink = `<a href="https://www.tiktok.com/search?q=${encodeURIComponent(ex.name + ' ejercicio')}" target="_blank" class="exercise-link-btn tiktok" title="Ver en TikTok">📱 TikTok</a>`;
  const ytLink = `<a href="https://www.youtube.com/results?search_query=${encodeURIComponent(ex.name + ' ejercicio técnica')}" target="_blank" class="exercise-link-btn youtube" title="Ver en YouTube">▶ YT</a>`;

  // Muscles
  const musclesPrimary = ex.muscles_primary?.length
    ? `<span class="text-xs text-muted">🎯 ${ex.muscles_primary.join(', ')}</span>`
    : '';

  return `
    <div class="exercise-section" id="ex-section-${logKey}">
      <div class="exercise-header" onclick="toggleExercise('${logKey}')">
        <div>
          <div class="exercise-name-row">
            <span class="exercise-name" id="ex-name-${logKey}">${ex.name}</span>
            <button class="replace-exercise-btn" onclick="event.stopPropagation();openRenameExercise('${logKey}')" title="Renombrar ejercicio">✏️</button>
          </div>
          <div class="exercise-equipment">${ex.equipment}</div>
          ${musclesPrimary}
        </div>
        <div class="exercise-actions" onclick="event.stopPropagation()">
          ${mwLink}${ttLink}${ytLink}
        </div>
      </div>
      ${ex.notes ? `<div class="exercise-coach-note">💬 ${ex.notes}</div>` : ''}
      <div class="sets-container" id="sets-${logKey}">
        ${weightHint ? `<div style="margin-bottom:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">${weightHint} <span class="text-xs text-muted">${ex.weight_note || ''}</span></div>` : ''}
        <table class="sets-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Peso (kg)</th>
              <th>Reps</th>
              <th>RIR</th>
              <th>Notas</th>
              <th>✓</th>
              <th></th>
            </tr>
          </thead>
          <tbody id="sets-body-${logKey}">${setsRows}</tbody>
        </table>
        <button class="add-set-btn" onclick="addSet('${logKey}', '${ssId}', '${routineKey}')">
          + Agregar serie
        </button>
        ${ss_restButtonHTML(ssId, ex.id)}
      </div>
    </div>`;
}

function ss_restButtonHTML(ssId, exId) {
  return `<button class="btn btn-ghost btn-sm mt-2" style="font-size:11px" onclick="startRestTimer(${State.settings.restDuration || 90})">
    ⏳ Descanso ${State.settings.restDuration || 90}s
  </button>`;
}

function renderSetRow(ex, idx, saved, logKey, ssId, routineKey) {
  const weight = saved?.weight ?? (ex.default_weight_kg ?? '');
  const reps = saved?.reps ?? '';
  const rir = saved?.rir ?? (ex.rir_target ?? '');
  const notes = saved?.notes ?? '';
  const done = saved?.done ?? false;
  const isTime = ex.id === 'plank'; // seconds, not reps
  const repLabel = isTime ? 'seg' : '';

  return `
    <tr id="set-row-${logKey}-${idx}" class="${done ? 'set-done-row' : ''}" style="${done ? 'opacity:0.6' : ''}">
      <td class="set-number">${idx + 1}</td>
      <td><input type="number" class="set-input weight-input" step="0.25" min="0"
        value="${weight}" placeholder="kg"
        onchange="saveSetData('${logKey}',${idx},'weight',this.value)"
        ${ex.default_weight_kg === null && !ex.musclewiki_slug ? 'placeholder="—"' : ''}
      /></td>
      <td><input type="number" class="set-input reps-input" min="0"
        value="${reps}" placeholder="${repLabel || 'reps'}"
        onchange="saveSetData('${logKey}',${idx},'reps',this.value)"
      /></td>
      <td><input type="number" class="set-input rir-input" min="0" max="5"
        value="${rir}" placeholder="RIR"
        onchange="saveSetData('${logKey}',${idx},'rir',this.value)"
      /></td>
      <td><input type="text" class="set-input notes-input"
        value="${notes}" placeholder="nota…"
        onchange="saveSetData('${logKey}',${idx},'notes',this.value)"
      /></td>
      <td>
        <button class="set-done-btn ${done ? 'done' : ''}"
          onclick="toggleSetDone('${logKey}',${idx},'${ssId}','${routineKey}',this)">
          ${done ? '✓' : ''}
        </button>
      </td>
      <td>
        <button class="set-delete-btn" onclick="deleteSet('${logKey}',${idx})">✕</button>
      </td>
    </tr>`;
}

window.toggleExercise = function toggleExercise(logKey) {
  const sets = document.getElementById('sets-' + logKey);
  if (sets) sets.style.display = sets.style.display === 'none' ? '' : '';
}

// ─── Set CRUD ─────────────────────────────────
function saveSetData(logKey, idx, field, value) {
  if (!State.today.log[logKey]) State.today.log[logKey] = [];
  while (State.today.log[logKey].length <= idx) {
    State.today.log[logKey].push({ weight: '', reps: '', rir: '', notes: '', done: false });
  }
  State.today.log[logKey][idx][field] = value;
  persistTodayLog();
}

window.addSet = function (logKey, ssId, routineKey) {
  if (!State.today.log[logKey]) State.today.log[logKey] = [];
  State.today.log[logKey].push({ weight: '', reps: '', rir: '', notes: '', done: false });
  const idx = State.today.log[logKey].length - 1;
  const tbody = document.getElementById('sets-body-' + logKey);
  if (!tbody) return;
  // Find ex data
  const ex = findExercise(logKey, routineKey);
  if (!ex) return;
  tbody.insertAdjacentHTML('beforeend', renderSetRow(ex, idx, null, logKey, ssId, routineKey));
  persistTodayLog();
};

window.deleteSet = function (logKey, idx) {
  if (!State.today.log[logKey]) return;
  State.today.log[logKey].splice(idx, 1);
  persistTodayLog();
  // Re-render rows
  const tbody = document.getElementById('sets-body-' + logKey);
  if (!tbody) return;
  const rows = tbody.querySelectorAll('tr');
  rows[idx]?.remove();
  // Renumber
  tbody.querySelectorAll('tr').forEach((r, i) => {
    const num = r.querySelector('.set-number');
    if (num) num.textContent = i + 1;
    r.id = r.id.replace(/-\d+$/, '-' + i);
  });
};

window.toggleSetDone = function (logKey, idx, ssId, routineKey, btn) {
  if (!State.today.log[logKey]) State.today.log[logKey] = [];
  while (State.today.log[logKey].length <= idx) {
    State.today.log[logKey].push({ weight: '', reps: '', rir: '', notes: '', done: false });
  }
  // Read current inputs into log before marking done
  const row = document.getElementById(`set-row-${logKey}-${idx}`);
  if (row) {
    const inputs = row.querySelectorAll('.set-input');
    inputs.forEach(inp => {
      if (inp.classList.contains('weight-input')) State.today.log[logKey][idx].weight = inp.value;
      else if (inp.classList.contains('reps-input')) State.today.log[logKey][idx].reps = inp.value;
      else if (inp.classList.contains('rir-input')) State.today.log[logKey][idx].rir = inp.value;
      else if (inp.classList.contains('notes-input')) State.today.log[logKey][idx].notes = inp.value;
    });
  }

  const wasDone = State.today.log[logKey][idx].done;
  State.today.log[logKey][idx].done = !wasDone;
  btn.classList.toggle('done', !wasDone);
  btn.textContent = !wasDone ? '✓' : '';
  const rowEl = document.getElementById(`set-row-${logKey}-${idx}`);
  if (rowEl) {
    rowEl.style.opacity = !wasDone ? '0.6' : '1';
  }
  persistTodayLog();

  if (!wasDone) {
    playBeep('set_done');
    startRestTimer(State.settings.restDuration || 90);
  }
  checkSessionComplete();
};

function findExercise(logKey, routineKey) {
  const r = getRoutineByKey(routineKey || State.today.sessionKey);
  if (!r) return null;
  for (const ss of r.superseries) {
    for (const ex of ss.exercises) {
      if (`${r.id}_${ex.id}` === logKey) return ex;
    }
  }
  return null;
}

function loadLogIntoInputs() {
  const dateLog = getLog()[State.today.date] || {};
  State.today.log = JSON.parse(JSON.stringify(dateLog));
  // Inputs are rendered with values from saved log in renderSetRow, so nothing extra needed
}

function persistTodayLog() {
  const all = getLog();
  all[State.today.date] = State.today.log;
  saveLog(all);
}

// ─── Rename exercise ──────────────────────────
window.openRenameExercise = function (logKey) {
  const nameEl = document.getElementById('ex-name-' + logKey);
  if (!nameEl) return;
  const current = nameEl.textContent;
  const newName = prompt('Nuevo nombre del ejercicio:', current);
  if (newName && newName.trim()) {
    nameEl.textContent = newName.trim();
    // Save override
    const overrides = JSON.parse(localStorage.getItem('ft_ex_overrides') || '{}');
    overrides[logKey] = newName.trim();
    localStorage.setItem('ft_ex_overrides', JSON.stringify(overrides));
    showToast('Ejercicio renombrado', 'success');
  }
};

// ─── Session Timer ────────────────────────────
function initSessionTimer() {
  const display = document.getElementById('sessionTimerDisplay');
  if (!display) return;
}

window.startSession = function () {
  if (State.today.startTime) return;
  State.today.startTime = Date.now() - State.today.elapsed * 1000;
  State.today.timerInterval = setInterval(() => {
    State.today.elapsed = Math.floor((Date.now() - State.today.startTime) / 1000);
    const el = document.getElementById('sessionTimerDisplay');
    if (el) el.textContent = formatDuration(State.today.elapsed);
  }, 1000);
  document.getElementById('startSessionBtn')?.classList.add('hidden');
  document.getElementById('pauseSessionBtn')?.classList.remove('hidden');
  document.getElementById('finishSessionBtn')?.classList.remove('hidden');
  showToast('Sesión iniciada ⏱', 'info');
};

window.pauseSession = function () {
  clearInterval(State.today.timerInterval);
  State.today.timerInterval = null;
  State.today.startTime = null;
  document.getElementById('startSessionBtn')?.classList.remove('hidden');
  document.getElementById('pauseSessionBtn')?.classList.add('hidden');
};

window.finishSession = function () {
  clearInterval(State.today.timerInterval);
  State.today.timerInterval = null;
  // Save session metadata
  const all = getLog();
  if (!all[State.today.date]) all[State.today.date] = {};
  all[State.today.date]._meta = {
    session_key: State.today.sessionKey,
    duration_sec: State.today.elapsed,
    finished_at: new Date().toISOString(),
  };
  saveLog(all);
  showToast(`Sesión completada en ${formatDuration(State.today.elapsed)} 🎉`, 'success');
  document.getElementById('finishSessionBtn')?.classList.add('hidden');
};

// ─── Superserie Timer ─────────────────────────
window.startSuperseriTimer = function (ssId, btn) {
  const key = 'ss_' + ssId;
  const display = document.getElementById('ss-timer-' + ssId);
  if (!display) return;

  if (State.exerciseTimers[key]) {
    // Stop
    clearInterval(State.exerciseTimers[key].interval);
    const elapsed = Math.floor((Date.now() - State.exerciseTimers[key].start) / 1000);
    display.textContent = formatDuration(elapsed);
    delete State.exerciseTimers[key];
    btn.textContent = '⏱';
    showToast(`Superserie: ${formatDuration(elapsed)}`, 'info');
  } else {
    // Start
    State.exerciseTimers[key] = {
      start: Date.now(),
      interval: setInterval(() => {
        const el = document.getElementById('ss-timer-' + ssId);
        if (el) el.textContent = formatDuration(Math.floor((Date.now() - State.exerciseTimers[key].start) / 1000));
      }, 1000),
    };
    btn.textContent = '⏹';
    display.textContent = '00:00';
  }
};

// ─── Countdown for warmup ─────────────────────
window.startCountdown = function (seconds, id, btn) {
  let remaining = seconds;
  btn.disabled = true;
  btn.textContent = formatDuration(remaining);
  const interval = setInterval(() => {
    remaining--;
    btn.textContent = formatDuration(remaining);
    if (remaining <= 3 && remaining > 0) playBeep('countdown');
    if (remaining <= 0) {
      clearInterval(interval);
      btn.disabled = false;
      btn.textContent = '✓ Listo';
      btn.style.background = 'var(--green)';
      btn.style.color = 'white';
      playBeep('set_done');
    }
  }, 1000);
};

// ─── Rest Timer ───────────────────────────────
function initRestTimer() {
  const el = document.getElementById('restTimer');
  if (!el) return;
  document.getElementById('restTimerSkip')?.addEventListener('click', () => stopRestTimer());
}

window.startRestTimer = function (seconds) {
  stopRestTimer();
  State.restTimer.total = seconds;
  State.restTimer.remaining = seconds;
  State.restTimer.active = true;
  const el = document.getElementById('restTimer');
  const fill = document.getElementById('restTimerFill');
  const count = document.getElementById('restTimerCount');
  if (!el) return;
  el.classList.add('visible');
  updateRestTimerUI();

  State.restTimer.interval = setInterval(() => {
    State.restTimer.remaining--;
    updateRestTimerUI();
    if (State.restTimer.remaining <= 3 && State.restTimer.remaining > 0) playBeep('countdown');
    if (State.restTimer.remaining <= 0) {
      stopRestTimer();
      playBeep('rest_done');
      showToast('¡Descansa terminado! 💪', 'success');
    }
  }, 1000);
};

function updateRestTimerUI() {
  const el = document.getElementById('restTimer');
  const fill = document.getElementById('restTimerFill');
  const count = document.getElementById('restTimerCount');
  if (!el) return;
  if (count) count.textContent = formatDuration(State.restTimer.remaining);
  if (fill) {
    const pct = (State.restTimer.remaining / State.restTimer.total) * 100;
    fill.style.width = pct + '%';
  }
}

function stopRestTimer() {
  clearInterval(State.restTimer.interval);
  State.restTimer.active = false;
  const el = document.getElementById('restTimer');
  if (el) el.classList.remove('visible');
}

// ─── Audio ────────────────────────────────────
function playBeep(type) {
  if (!State.settings.audioEnabled) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    gain.gain.value = State.settings.audioVolume || 0.4;

    const configs = {
      set_done: { freq: 880, duration: 0.15, type: 'sine' },
      rest_done: { freq: 660, duration: 0.3, type: 'triangle' },
      countdown: { freq: 440, duration: 0.08, type: 'square' },
      session_end: { freq: 1047, duration: 0.5, type: 'sine' },
    };
    const cfg = configs[type] || configs.set_done;
    osc.type = cfg.type;
    osc.frequency.value = cfg.freq;
    osc.start();
    osc.stop(ctx.currentTime + cfg.duration);
    ctx.close();
  } catch (e) { /* silent fail if audio blocked */ }
}

// ─── Session complete check ───────────────────
function checkSessionComplete() {
  const key = State.today.sessionKey;
  const routine = getRoutineByKey(key);
  if (!routine) return;
  let totalSets = 0, doneSets = 0;
  for (const ss of routine.superseries) {
    for (const ex of ss.exercises) {
      const logKey = `${key}_${ex.id}`;
      const sets = State.today.log[logKey] || [];
      totalSets += ex.target_sets;
      doneSets += sets.filter(s => s.done).length;
    }
  }
  if (totalSets > 0 && doneSets >= totalSets) {
    showToast('¡Sesión completada! 🎉', 'success');
    playBeep('session_end');
  }
}

// ─── Postural Routine ─────────────────────────
function renderPosturalRoutine(container) {
  if (!container || !State.routine) return;
  const p = State.routine.postural_routine;
  const rows = p.exercises.map((ex, i) => {
    const detail = ex.type === 'timed'
      ? `${ex.sets}×${ex.duration_sec}s`
      : `${ex.sets}×${ex.reps} reps`;
    return `<tr>
      <td style="padding:8px 6px;font-weight:600;font-size:14px">${ex.name}</td>
      <td style="padding:8px 6px;font-size:13px;color:var(--text-muted)">${detail} ${ex.notes ? '· ' + ex.notes : ''}</td>
      <td style="padding:8px 6px">
        ${ex.type === 'timed'
          ? `<button class="btn btn-sm btn-secondary" onclick="startCountdown(${ex.duration_sec},'post-${i}',this)">⏱ ${ex.duration_sec}s</button>`
          : `<button class="btn btn-sm btn-secondary" onclick="this.style.background='var(--green)';this.style.color='white';this.textContent='✓'">Listo</button>`
        }
      </td>
    </tr>`;
  }).join('');

  container.innerHTML = `
    <div class="card mt-4">
      <div class="font-bold mb-3" style="font-size:16px">🧘 ${p.name} <span class="text-xs text-muted">(${p.duration_min} min)</span></div>
      <table style="width:100%;border-collapse:collapse">
        <thead><tr>
          <th class="text-xs text-muted" style="text-align:left;padding:4px 6px;border-bottom:1px solid var(--border)">Ejercicio</th>
          <th class="text-xs text-muted" style="text-align:left;padding:4px 6px;border-bottom:1px solid var(--border)">Protocolo</th>
          <th style="padding:4px 6px;border-bottom:1px solid var(--border)"></th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

// ─── HISTORY VIEW ─────────────────────────────
function renderHistoryView() {
  const container = document.getElementById('historyList');
  if (!container) return;
  const logs = getLog();
  const dates = Object.keys(logs).filter(d => !d.startsWith('_')).sort((a, b) => b.localeCompare(a));

  if (dates.length === 0) {
    container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📋</div><div class="empty-state-title">Sin historial todavía</div><div class="empty-state-text">Registra tu primera sesión en la pestaña de hoy.</div></div>';
    return;
  }

  container.innerHTML = dates.map(date => {
    const dayLog = logs[date];
    const meta = dayLog._meta || {};
    const key = meta.session_key || 'unknown';
    const totalSets = Object.keys(dayLog).filter(k => k !== '_meta').reduce((acc, k) => acc + (dayLog[k]?.length || 0), 0);
    const doneSets = Object.keys(dayLog).filter(k => k !== '_meta').reduce((acc, k) => acc + (dayLog[k]?.filter(s => s.done).length || 0), 0);
    const totalVolume = Object.keys(dayLog).filter(k => k !== '_meta').reduce((acc, k) => {
      return acc + (dayLog[k] || []).reduce((a, s) => a + (parseFloat(s.weight) || 0) * (parseInt(s.reps) || 0), 0);
    }, 0);
    const duration = meta.duration_sec ? formatDuration(meta.duration_sec) : '—';

    return `
      <div class="session-log-card" onclick="expandSessionLog('${date}')">
        <div class="session-log-header">
          <div>
            <span class="badge badge-${key} mr-2">${SESSION_EMOJIS[key] || '•'} ${key.toUpperCase()}</span>
            <span class="session-log-title">${formatDate(date)}</span>
          </div>
          <span class="session-log-date">${duration}</span>
        </div>
        <div class="session-log-stats">
          <span class="session-log-stat">Series: <strong>${doneSets}/${totalSets}</strong></span>
          <span class="session-log-stat">Volumen: <strong>${totalVolume.toLocaleString()}kg</strong></span>
        </div>
        <div id="log-detail-${date}" style="display:none;margin-top:12px"></div>
      </div>`;
  }).join('');
}

window.expandSessionLog = function (date) {
  const detail = document.getElementById('log-detail-' + date);
  if (!detail) return;
  if (detail.style.display !== 'none') { detail.style.display = 'none'; return; }
  const dayLog = getLog()[date] || {};
  let html = '';
  Object.keys(dayLog).filter(k => k !== '_meta').forEach(logKey => {
    const sets = dayLog[logKey];
    if (!sets || sets.length === 0) return;
    const exName = logKey.replace(/^[^_]+_/, '').replace(/_/g, ' ');
    html += `<div style="margin-bottom:8px">
      <div class="text-sm font-bold">${exName}</div>
      <div class="text-xs text-muted">${sets.map((s,i) => `S${i+1}: ${s.weight||'—'}kg × ${s.reps||'—'} reps (RIR ${s.rir||'?'})`).join(' · ')}</div>
    </div>`;
  });
  detail.innerHTML = html || '<div class="text-xs text-muted">Sin datos de series</div>';
  detail.style.display = 'block';
};

window.filterHistoryByDate = function (date) {
  switchView('history');
  setTimeout(() => {
    const card = document.querySelector(`[onclick="expandSessionLog('${date}')"]`);
    if (card) { card.scrollIntoView({ behavior: 'smooth' }); expandSessionLog(date); }
  }, 200);
};

// ─── STATS / CHARTS VIEW ──────────────────────
function renderCharts() {
  renderVolumeChart();
  renderProgressChart();
  renderSplitChart();
  populateExerciseSelector();
}

function getVolumeByDay(days = 30) {
  const logs = getLog();
  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const ds = d.toISOString().slice(0, 10);
    const dayLog = logs[ds] || {};
    const volume = Object.keys(dayLog).filter(k => k !== '_meta').reduce((acc, k) => {
      return acc + (dayLog[k] || []).reduce((a, s) => a + (parseFloat(s.weight) || 0) * (parseInt(s.reps) || 0), 0);
    }, 0);
    if (volume > 0) result.push({ date: ds, volume });
  }
  return result;
}

function getProgressForExercise(exId) {
  const logs = getLog();
  const result = [];
  Object.keys(logs).sort().forEach(date => {
    const dayLog = logs[date] || {};
    Object.keys(dayLog).filter(k => k !== '_meta').forEach(logKey => {
      if (logKey.includes(exId)) {
        const sets = dayLog[logKey] || [];
        const maxWeight = Math.max(...sets.map(s => parseFloat(s.weight) || 0));
        if (maxWeight > 0) result.push({ date, maxWeight });
      }
    });
  });
  return result;
}

function renderVolumeChart() {
  const canvas = document.getElementById('volumeChart');
  if (!canvas || !window.Chart) return;
  const data = getVolumeByDay(30);
  if (State.charts.volumeChart) State.charts.volumeChart.destroy();

  const isDark = State.settings.theme === 'dark';
  const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
  const textColor = isDark ? '#A89E88' : '#5C5849';

  State.charts.volumeChart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: data.map(d => formatDate(d.date)),
      datasets: [{
        label: 'Volumen (kg)',
        data: data.map(d => d.volume),
        backgroundColor: 'rgba(212, 130, 10, 0.7)',
        borderColor: '#D4820A',
        borderWidth: 1,
        borderRadius: 4,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { mode: 'index' } },
      scales: {
        x: { ticks: { color: textColor, maxRotation: 45 }, grid: { color: gridColor } },
        y: { ticks: { color: textColor }, grid: { color: gridColor } }
      }
    }
  });
}

function renderProgressChart() {
  const canvas = document.getElementById('progressChart');
  const selector = document.getElementById('exerciseSelector');
  if (!canvas || !window.Chart) return;
  const exId = selector?.value || '';
  const data = exId ? getProgressForExercise(exId) : [];
  if (State.charts.progressChart) State.charts.progressChart.destroy();

  const isDark = State.settings.theme === 'dark';
  const textColor = isDark ? '#A89E88' : '#5C5849';
  const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';

  State.charts.progressChart = new Chart(canvas, {
    type: 'line',
    data: {
      labels: data.map(d => formatDate(d.date)),
      datasets: [{
        label: 'Peso máximo (kg)',
        data: data.map(d => d.maxWeight),
        borderColor: '#F0A835',
        backgroundColor: 'rgba(240, 168, 53, 0.15)',
        tension: 0.3, fill: true,
        pointBackgroundColor: '#F0A835', pointRadius: 5,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { labels: { color: textColor } } },
      scales: {
        x: { ticks: { color: textColor }, grid: { color: gridColor } },
        y: { ticks: { color: textColor }, grid: { color: gridColor } }
      }
    }
  });
}

function renderSplitChart() {
  const canvas = document.getElementById('splitChart');
  if (!canvas || !window.Chart) return;
  const logs = getLog();
  const counts = { push: 0, pull: 0, legs: 0, cardio: 0 };
  Object.values(logs).forEach(d => {
    const key = d._meta?.session_key;
    if (key && counts[key] !== undefined) counts[key]++;
  });
  if (State.charts.splitChart) State.charts.splitChart.destroy();

  const isDark = State.settings.theme === 'dark';
  const textColor = isDark ? '#A89E88' : '#5C5849';

  State.charts.splitChart = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: ['PUSH', 'PULL', 'LEGS', 'CARDIO'],
      datasets: [{
        data: Object.values(counts),
        backgroundColor: ['#C0392B','#1565C0','#2E7D52','#7B1FA2'],
        borderWidth: 0,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { labels: { color: textColor } } }
    }
  });
}

function populateExerciseSelector() {
  const sel = document.getElementById('exerciseSelector');
  if (!sel || !State.routine) return;
  sel.innerHTML = '<option value="">— Elige ejercicio —</option>';
  for (const r of State.routine.routines) {
    for (const ss of r.superseries) {
      for (const ex of ss.exercises) {
        const opt = document.createElement('option');
        opt.value = ex.id;
        opt.textContent = `${ex.name} (${r.name})`;
        sel.appendChild(opt);
      }
    }
  }
  sel.addEventListener('change', renderProgressChart);
}

window.switchChartPeriod = function (period, btn) {
  document.querySelectorAll('.chart-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  const days = period === 'week' ? 7 : period === 'month' ? 30 : 90;
  const data = getVolumeByDay(days);
  if (State.charts.volumeChart) {
    State.charts.volumeChart.data.labels = data.map(d => formatDate(d.date));
    State.charts.volumeChart.data.datasets[0].data = data.map(d => d.volume);
    State.charts.volumeChart.update();
  }
};

// ─── DASHBOARD ────────────────────────────────
function updateDashboard() {
  if (!State.routine) return;
  const logs = getLog();
  const phase = getCurrentPhase();

  // Current week sessions
  const today = new Date();
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - today.getDay() + 1);
  let weekSessions = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    if (logs[d.toISOString().slice(0,10)]) weekSessions++;
  }

  // Total sessions
  const totalSessions = Object.keys(logs).filter(k => logs[k]._meta).length;

  // Total volume
  const totalVolume = Object.values(logs).reduce((acc, day) => {
    return acc + Object.keys(day).filter(k => k !== '_meta').reduce((a, k) => {
      return a + (day[k] || []).reduce((s, set) => s + (parseFloat(set.weight)||0)*(parseInt(set.reps)||0), 0);
    }, 0);
  }, 0);

  // Streak
  let streak = 0;
  for (let i = 0; ; i++) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const ds = d.toISOString().slice(0,10);
    if (logs[ds]) streak++;
    else if (i > 0) break;
  }

  const stats = [
    { label: 'Sesiones esta semana', value: weekSessions, unit: '/ 5', icon: '📅' },
    { label: 'Sesiones totales', value: totalSessions, unit: 'sesiones', icon: '🏆' },
    { label: 'Volumen total', value: Math.round(totalVolume / 1000), unit: 'toneladas', icon: '⚡' },
    { label: 'Racha actual', value: streak, unit: 'días', icon: '🔥' },
  ];

  const grid = document.getElementById('dashboardStats');
  if (grid) {
    grid.innerHTML = stats.map(s => `
      <div class="stat-card">
        <div class="stat-label">${s.icon} ${s.label}</div>
        <div class="stat-value">${s.value}</div>
        <div class="stat-unit">${s.unit}</div>
      </div>`).join('');
  }

  // Phase progress
  if (phase) {
    const startWeek = phase.weeks[0];
    const endWeek = phase.weeks[1];
    const start = new Date(State.routine.profile.training_start);
    const now = new Date();
    const currentWeek = Math.min(Math.floor((now - start) / (7 * 86400000)) + 1, endWeek);
    const pct = Math.round(((currentWeek - startWeek) / (endWeek - startWeek + 1)) * 100);

    const phaseEl = document.getElementById('phaseInfo');
    if (phaseEl) {
      phaseEl.innerHTML = `
        <div class="flex justify-between items-center mb-2">
          <span class="font-bold">Fase ${phase.id}: ${phase.name}</span>
          <span class="badge badge-accent">Sem ${currentWeek} de ${endWeek}</span>
        </div>
        <div class="phase-progress-bar"><div class="phase-progress-fill" style="width:${pct}%"></div></div>
        <div class="text-xs text-muted mt-2">${phase.notes}</div>
        <div class="grid-3 mt-3" style="gap:8px">
          <div class="stat-card card-sm text-center"><div class="stat-label">Kcal</div><div class="font-bold font-mono">${phase.kcal}</div></div>
          <div class="stat-card card-sm text-center"><div class="stat-label">Proteína</div><div class="font-bold font-mono">${phase.protein_g}g</div></div>
          <div class="stat-card card-sm text-center"><div class="stat-label">Carbos</div><div class="font-bold font-mono">${phase.carbs_g}g</div></div>
        </div>`;
    }
  }

  // Dashboard mini volume chart
  const dashCanvas = document.getElementById('dashVolumeChart');
  if (dashCanvas && window.Chart) {
    const data = getVolumeByDay(14);
    if (State.charts._dashVolume) State.charts._dashVolume.destroy();
    const isDark = State.settings.theme === 'dark';
    const gridColor = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
    const textColor = isDark ? '#A89E88' : '#5C5849';
    State.charts._dashVolume = new Chart(dashCanvas, {
      type: 'bar',
      data: {
        labels: data.map(d => formatDate(d.date)),
        datasets: [{
          data: data.map(d => d.volume),
          backgroundColor: 'rgba(212,130,10,0.65)',
          borderColor: '#D4820A',
          borderWidth: 1,
          borderRadius: 3,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: textColor, maxRotation: 45, font: { size: 10 } }, grid: { color: gridColor } },
          y: { ticks: { color: textColor, font: { size: 10 } }, grid: { color: gridColor } }
        }
      }
    });
  }
}

// ─── PROFILE VIEW ─────────────────────────────
function updateProfileView() {
  if (!State.routine) return;
  const p = State.routine.profile;
  const el = document.getElementById('profileContent');
  if (!el) return;

  const supps = State.routine.supplements || [];
  const suppHTML = supps.map(s => `
    <div class="supplement-item">
      <div class="supplement-priority">${s.priority}</div>
      <div>
        <div class="supplement-name">${s.name}</div>
        <div class="supplement-dose">${s.dose} · ${s.timing}</div>
      </div>
    </div>`).join('');

  el.innerHTML = `
    <div class="grid-2 gap-4 mb-4">
      <div class="card">
        <div class="flex gap-3 items-center mb-4">
          <div class="profile-avatar">💪</div>
          <div>
            <div class="font-bold" style="font-size:18px">${p.name}</div>
            <div class="text-sm text-muted">${p.goal} · ${p.diet_type}</div>
          </div>
        </div>
        <div class="grid-2" style="gap:12px">
          <div><div class="stat-label">Edad</div><div class="font-bold font-mono">${p.age} años</div></div>
          <div><div class="stat-label">Peso</div><div class="font-bold font-mono">${p.weight_kg} kg</div></div>
          <div><div class="stat-label">Altura</div><div class="font-bold font-mono">${p.height_cm} cm</div></div>
          <div><div class="stat-label">Grasa corporal</div><div class="font-bold font-mono">${p.body_fat_pct}%</div></div>
        </div>
      </div>
      <div class="card">
        <div class="section-label">Suplementos prioritarios</div>
        ${suppHTML}
      </div>
    </div>`;
}

// ─── ROUTINES VIEW ────────────────────────────
function renderRoutinesView() {
  const container = document.getElementById('routinesContent');
  if (!container || !State.routine) return;

  const importBtn = `
    <div class="flex gap-2 mb-4 flex-wrap">
      <button class="btn btn-secondary" onclick="openImportModal()">📥 Importar rutina JSON</button>
      <button class="btn btn-secondary" onclick="exportRoutineJSON()">📤 Exportar JSON actual</button>
    </div>`;

  const routineCards = State.routine.routines.map(r => {
    const exCount = r.superseries.reduce((a, ss) => a + ss.exercises.length, 0);
    const ssCount = r.superseries.length;

    const ssDetails = r.superseries.map(ss => `
      <div style="margin-bottom:12px">
        <div class="section-label">${ss.label}</div>
        ${ss.exercises.map(ex => `
          <div class="flex justify-between items-center" style="padding:6px 0;border-bottom:1px solid var(--border)">
            <div>
              <div class="text-sm font-bold">${ex.name}</div>
              <div class="text-xs text-muted">${ex.equipment} · ${ex.target_sets}×${ex.rep_range[0]}–${ex.rep_range[1]} reps</div>
            </div>
            <div>
              ${ex.default_weight_kg ? `<span class="badge badge-accent">${ex.default_weight_kg}kg</span>` : ''}
            </div>
          </div>`).join('')}
      </div>`).join('');

    return `
      <div class="routine-card">
        <div class="routine-card-header" onclick="toggleRoutineCard('routine-${r.id}')">
          <div>
            <span class="badge badge-${r.color_key} mr-2">${SESSION_EMOJIS[r.id] || '•'} ${r.name}</span>
            <span class="routine-card-title">${r.full_name}</span>
          </div>
          <div class="text-xs text-muted">${ssCount} superseries · ${exCount} ejercicios ▾</div>
        </div>
        <div class="routine-card-body" id="routine-${r.id}">
          ${ssDetails}
        </div>
      </div>`;
  }).join('');

  container.innerHTML = importBtn + routineCards;
}

window.toggleRoutineCard = function (id) {
  const el = document.getElementById(id);
  if (el) el.classList.toggle('open');
};

// ─── JSON Import/Export ───────────────────────
window.openImportModal = function () {
  document.getElementById('importModal')?.classList.add('open');
};
window.closeImportModal = function () {
  document.getElementById('importModal')?.classList.remove('open');
};
window.applyImportedJSON = function () {
  const txt = document.getElementById('importTextarea')?.value;
  if (!txt) return;
  try {
    const parsed = JSON.parse(txt);
    if (!parsed.profile || !parsed.routines) throw new Error('JSON inválido: falta profile o routines');
    State.routine = parsed;
    localStorage.setItem('ft_routine_override', JSON.stringify(parsed));
    closeImportModal();
    renderToday();
    renderRoutinesView();
    updateProfileView();
    renderWeekStrip();
    showToast('Rutina importada y guardada ✓', 'success');
  } catch (e) {
    showToast('Error en JSON: ' + e.message, 'error');
  }
};
window.exportRoutineJSON = function () {
  if (!State.routine) return;
  const blob = new Blob([JSON.stringify(State.routine, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'routine.json';
  a.click();
  showToast('JSON exportado', 'success');
};

// ─── SETTINGS VIEW ────────────────────────────
function renderSettingsView() {
  const el = document.getElementById('settingsContent');
  if (!el) return;

  const playlistsHTML = (State.settings.playlists || []).map((p, i) => `
    <div class="flex items-center gap-2 mb-2" id="playlist-item-${i}">
      <div class="flex-1">
        <div class="text-sm font-bold">${p.name}</div>
        <div class="text-xs text-muted">${p.url}</div>
      </div>
      <a href="${p.url}" target="_blank" class="btn btn-sm btn-secondary">▶ Play</a>
      <button class="btn btn-sm btn-danger" onclick="removePlaylist(${i})">✕</button>
    </div>`).join('') || '<div class="text-sm text-muted">Sin playlists guardadas.</div>';

  el.innerHTML = `
    <div class="grid-2 gap-4">
      <div class="card">
        <div class="section-label">Apariencia</div>
        <div class="form-group mb-3">
          <label class="form-label">Tema</label>
          <select class="form-select" onchange="changeThemeSetting(this.value)">
            <option value="dark" ${State.settings.theme==='dark'?'selected':''}>Oscuro</option>
            <option value="light" ${State.settings.theme==='light'?'selected':''}>Claro</option>
          </select>
        </div>
      </div>

      <div class="card">
        <div class="section-label">Audio</div>
        <div class="form-group mb-3">
          <label class="form-label">Audio de timers</label>
          <select class="form-select" onchange="changeAudioSetting('enabled', this.value==='true')">
            <option value="true" ${State.settings.audioEnabled?'selected':''}>Activado</option>
            <option value="false" ${!State.settings.audioEnabled?'selected':''}>Desactivado</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Volumen (${Math.round((State.settings.audioVolume||0.5)*100)}%)</label>
          <input type="range" min="0" max="1" step="0.1" value="${State.settings.audioVolume||0.5}"
            oninput="changeAudioSetting('volume', parseFloat(this.value))"
            style="width:100%;accent-color:var(--accent)"/>
        </div>
      </div>

      <div class="card">
        <div class="section-label">Entrenamiento</div>
        <div class="form-group">
          <label class="form-label">Descanso entre series (segundos)</label>
          <input type="number" class="form-input" value="${State.settings.restDuration||90}" min="15" max="300"
            onchange="State.settings.restDuration=parseInt(this.value);saveSettings()" />
        </div>
      </div>

      <div class="card">
        <div class="section-label">🎵 Playlists de música</div>
        <div class="text-xs text-muted mb-3">Abre Spotify o YouTube con un clic antes de entrenar.</div>
        <div id="playlistList">${playlistsHTML}</div>
        <div class="divider"></div>
        <div class="form-group mb-2">
          <label class="form-label">Nombre de la playlist</label>
          <input type="text" class="form-input" id="newPlaylistName" placeholder="Ej: Workout Español" />
        </div>
        <div class="form-group mb-3">
          <label class="form-label">URL (Spotify / YouTube)</label>
          <input type="url" class="form-input" id="newPlaylistUrl" placeholder="https://open.spotify.com/playlist/..." />
        </div>
        <button class="btn btn-primary btn-sm" onclick="addPlaylist()">+ Agregar playlist</button>
      </div>

      <div class="card" style="grid-column:1/-1">
        <div class="section-label">⚠️ Zona peligrosa</div>
        <div class="flex gap-2 flex-wrap">
          <button class="btn btn-danger" onclick="confirmClearLogs()">🗑 Borrar todo el historial</button>
          <button class="btn btn-secondary" onclick="exportAllData()">💾 Exportar todos los datos</button>
        </div>
      </div>
    </div>`;
}

window.changeThemeSetting = function (val) {
  State.settings.theme = val;
  applyTheme(val);
  saveSettings();
};
window.changeAudioSetting = function (field, val) {
  if (field === 'enabled') State.settings.audioEnabled = val;
  if (field === 'volume') State.settings.audioVolume = val;
  saveSettings();
};
window.addPlaylist = function () {
  const name = document.getElementById('newPlaylistName')?.value.trim();
  const url = document.getElementById('newPlaylistUrl')?.value.trim();
  if (!name || !url) { showToast('Completa nombre y URL', 'error'); return; }
  State.settings.playlists = State.settings.playlists || [];
  State.settings.playlists.push({ name, url });
  saveSettings();
  renderSettingsView();
  showToast('Playlist guardada 🎵', 'success');
};
window.removePlaylist = function (idx) {
  State.settings.playlists.splice(idx, 1);
  saveSettings();
  renderSettingsView();
};
window.confirmClearLogs = function () {
  if (confirm('¿Seguro que quieres borrar TODO el historial de entrenamiento? Esta acción no se puede deshacer.')) {
    localStorage.removeItem('ft_logs');
    State.today.log = {};
    showToast('Historial borrado', 'info');
    renderHistoryView();
    updateDashboard();
  }
};
window.exportAllData = function () {
  const data = {
    logs: getLog(),
    settings: State.settings,
    routine: State.routine,
    exported_at: new Date().toISOString(),
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `fitforge-backup-${todayStr()}.json`;
  a.click();
  showToast('Datos exportados', 'success');
};

// ─── Toast ────────────────────────────────────
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  requestAnimationFrame(() => { requestAnimationFrame(() => toast.classList.add('visible')); });
  setTimeout(() => {
    toast.classList.remove('visible');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Expose to HTML
window.State = State;
window.switchView = switchView;
window.showToast = showToast;
window.startRestTimer = startRestTimer;
window.renderCharts = renderCharts;
// Expose utilities needed by modules.js
window.getCurrentPhase = getCurrentPhase;
window.formatDate = formatDate;
window.formatDuration = formatDuration;
window.todayStr = todayStr;
window.getLog = getLog;
