/* ==============================================
   FitForge — modules.js
   Measurements · Nutrition · Onboarding · Prompts
   ============================================== */

// ─── STORAGE HELPERS ──────────────────────────
function getMeasurements() {
  return JSON.parse(localStorage.getItem('ft_measurements') || '[]');
}
function saveMeasurements(data) {
  localStorage.setItem('ft_measurements', JSON.stringify(data));
}
function getNutritionLog() {
  return JSON.parse(localStorage.getItem('ft_nutrition') || '{}');
}
function saveNutritionLog(data) {
  localStorage.setItem('ft_nutrition', JSON.stringify(data));
}
function getOnboardingData() {
  return JSON.parse(localStorage.getItem('ft_onboarding') || '{}');
}
function saveOnboardingData(data) {
  localStorage.setItem('ft_onboarding', JSON.stringify(data));
}

// ─── MODULE REGISTRY ──────────────────────────
// Called from app.js switchView
window.onModuleView = function (view) {
  if (view === 'measurements') renderMeasurementsView();
  if (view === 'nutrition') renderNutritionView();
  if (view === 'onboarding') renderOnboardingView();
};

// ═══════════════════════════════════════════════
//  MEASUREMENTS MODULE
// ═══════════════════════════════════════════════

const MEASUREMENTS_CONFIG = {
  male: [
    { key: 'weight',   label: 'Peso',       icon: '⚖️',  unit: 'kg',  color: '#F0A835', tip: 'Mañana en ayunas' },
    { key: 'bodyfat',  label: '% Grasa',    icon: '📊',  unit: '%',   color: '#EF5350', tip: 'Estimación o cinta' },
    { key: 'chest',    label: 'Pecho',      icon: '💪',  unit: 'cm',  color: '#64B5F6', tip: 'Línea de los pezones' },
    { key: 'waist',    label: 'Cintura',    icon: '📏',  unit: 'cm',  color: '#FF7043', tip: 'Punto más delgado del torso' },
    { key: 'hips',     label: 'Cadera',     icon: '🍑',  unit: 'cm',  color: '#CE93D8', tip: 'Punto más ancho de la cadera' },
    { key: 'neck',     label: 'Cuello',     icon: '🔵',  unit: 'cm',  color: '#4DB6AC', tip: 'Mitad del cuello' },
    { key: 'shoulders',label: 'Hombros',    icon: '🏋️', unit: 'cm',  color: '#81C784', tip: 'Punto más ancho de hombros' },
    { key: 'bicep_l',  label: 'Bícep Izq',  icon: '💪',  unit: 'cm',  color: '#FFD54F', tip: 'Bícep contraído, punto más alto' },
    { key: 'bicep_r',  label: 'Bícep Der',  icon: '💪',  unit: 'cm',  color: '#FFD54F', tip: 'Bícep contraído, punto más alto' },
    { key: 'thigh_l',  label: 'Muslo Izq',  icon: '🦵',  unit: 'cm',  color: '#A5D6A7', tip: '10 cm bajo el pliegue glúteo' },
    { key: 'thigh_r',  label: 'Muslo Der',  icon: '🦵',  unit: 'cm',  color: '#A5D6A7', tip: '10 cm bajo el pliegue glúteo' },
    { key: 'calf_l',   label: 'Pantorrilla Izq', icon: '🦵', unit: 'cm', color: '#80CBC4', tip: 'Punto más ancho' },
    { key: 'calf_r',   label: 'Pantorrilla Der', icon: '🦵', unit: 'cm', color: '#80CBC4', tip: 'Punto más ancho' },
    { key: 'abdomen',  label: 'Abdomen',    icon: '🎯',  unit: 'cm',  color: '#FFAB91', tip: 'Al nivel del ombligo' },
    { key: 'glutes',   label: 'Glúteos',    icon: '🍑',  unit: 'cm',  color: '#F48FB1', tip: 'Punto más prominente' },
  ],
  female: [
    { key: 'weight',   label: 'Peso',       icon: '⚖️',  unit: 'kg',  color: '#F0A835', tip: 'Mañana en ayunas' },
    { key: 'bodyfat',  label: '% Grasa',    icon: '📊',  unit: '%',   color: '#EF5350', tip: 'Estimación o cinta' },
    { key: 'bust',     label: 'Busto',      icon: '💜',  unit: 'cm',  color: '#F48FB1', tip: 'Punto más ancho del busto' },
    { key: 'underbust',label: 'Bajo busto', icon: '🔵',  unit: 'cm',  color: '#CE93D8', tip: 'Justo bajo el busto' },
    { key: 'waist',    label: 'Cintura',    icon: '📏',  unit: 'cm',  color: '#FF7043', tip: 'Punto más delgado del torso' },
    { key: 'hips',     label: 'Cadera',     icon: '🍑',  unit: 'cm',  color: '#CE93D8', tip: 'Punto más ancho de la cadera' },
    { key: 'thigh_l',  label: 'Muslo Izq',  icon: '🦵',  unit: 'cm',  color: '#A5D6A7', tip: '10 cm bajo el pliegue glúteo' },
    { key: 'thigh_r',  label: 'Muslo Der',  icon: '🦵',  unit: 'cm',  color: '#A5D6A7', tip: '10 cm bajo el pliegue glúteo' },
    { key: 'arms_l',   label: 'Brazo Izq',  icon: '💪',  unit: 'cm',  color: '#FFD54F', tip: 'Punto más ancho del brazo' },
    { key: 'arms_r',   label: 'Brazo Der',  icon: '💪',  unit: 'cm',  color: '#FFD54F', tip: 'Punto más ancho del brazo' },
    { key: 'calf_l',   label: 'Pantorrilla Izq', icon: '🦵', unit: 'cm', color: '#80CBC4', tip: 'Punto más ancho' },
    { key: 'calf_r',   label: 'Pantorrilla Der', icon: '🦵', unit: 'cm', color: '#80CBC4', tip: 'Punto más ancho' },
    { key: 'abdomen',  label: 'Abdomen',    icon: '🎯',  unit: 'cm',  color: '#FFAB91', tip: 'Al nivel del ombligo' },
    { key: 'glutes',   label: 'Glúteos',    icon: '🍑',  unit: 'cm',  color: '#F48FB1', tip: 'Punto más prominente' },
    { key: 'neck',     label: 'Cuello',     icon: '🔵',  unit: 'cm',  color: '#4DB6AC', tip: 'Mitad del cuello' },
  ],
};

function recommendCheckinFrequency(goal) {
  const map = {
    recomposition: { freq: 14, label: 'cada 2 semanas', reason: 'Los cambios de recomposición son lentos — 2 semanas te dará señal real sin obsesionarte.' },
    bulk: { freq: 7, label: 'semanal', reason: 'En volumen los cambios son más rápidos, semanal te ayuda a no pasarte.' },
    cut: { freq: 7, label: 'semanal', reason: 'En definición es importante hacer seguimiento frecuente de pérdidas.' },
    default: { freq: 14, label: 'cada 2 semanas', reason: 'Frecuencia recomendada general para ver progreso sin microgestión.' },
  };
  return map[goal] || map.default;
}

function getLastMeasurement() {
  const all = getMeasurements();
  return all.length > 0 ? all[all.length - 1] : null;
}
function getDelta(key, currentValue) {
  const prev = getLastMeasurement();
  if (!prev || !prev.data[key] || !currentValue) return null;
  return parseFloat(currentValue) - parseFloat(prev.data[key]);
}

function renderMeasurementsView() {
  const container = document.getElementById('measurementsContent');
  if (!container) return;

  const onb = getOnboardingData();
  const gender = onb.gender || 'male';
  const goal = onb.goal || 'recomposition';
  const config = MEASUREMENTS_CONFIG[gender];
  const history = getMeasurements();
  const last = history.length > 0 ? history[history.length - 1] : null;
  const rec = recommendCheckinFrequency(goal);

  // Freq recommendation banner
  const freqBanner = `
    <div class="card card-sm flex items-center gap-3 mb-4" style="border-color:var(--accent)">
      <span style="font-size:24px">📅</span>
      <div>
        <div class="font-bold text-sm">Check-in recomendado: ${rec.label}</div>
        <div class="text-xs text-muted">${rec.reason}</div>
      </div>
      <div style="margin-left:auto">
        ${last ? `<span class="badge badge-accent">Último: ${formatDateShort(last.date)}</span>` : '<span class="badge" style="background:var(--surface)">Sin registros</span>'}
      </div>
    </div>`;

  // Input form
  const inputCards = config.map(m => {
    const lastVal = last?.data[m.key] || '';
    return `
      <div class="measure-input-group">
        <div class="measure-label"><span class="measure-icon">${m.icon}</span>${m.label}</div>
        <div class="measure-value-row">
          <input type="number" class="measure-input" step="0.1" min="0"
            id="measure-${m.key}" value=""
            placeholder="${lastVal || '—'}"
            title="${m.tip}"
          />
          <span class="measure-unit">${m.unit}</span>
        </div>
        <div class="text-xs text-muted" style="margin-top:3px">${m.tip}</div>
        ${lastVal ? `<div class="measure-delta neutral" id="delta-${m.key}">Anterior: ${lastVal}${m.unit}</div>` : ''}
      </div>`;
  }).join('');

  // Photo upload section
  const photoHTML = `
    <div class="card mb-4">
      <div class="font-bold mb-2" style="font-size:15px">📸 Fotos de progreso <span class="text-xs text-muted">(opcional · solo local)</span></div>
      <div class="photo-grid" id="photoPreviewGrid"></div>
      <div class="photo-upload-zone mt-3" onclick="document.getElementById('photoFileInput').click()">
        <div style="font-size:24px">📷</div>
        <div class="text-sm font-bold mt-1">Agregar fotos</div>
        <div class="text-xs text-muted">Frente · Perfil · Espalda — Solo se guardan localmente</div>
      </div>
      <input type="file" id="photoFileInput" accept="image/*" multiple style="display:none"
        onchange="handlePhotoUpload(this)" />
      <div id="photoPendingGrid" class="photo-grid mt-2"></div>
    </div>`;

  // Save button
  const saveBtn = `
    <div class="flex gap-2 mt-4 mb-6">
      <button class="btn btn-primary" onclick="saveCheckin()">💾 Guardar check-in de hoy</button>
      <button class="btn btn-secondary" onclick="toggleMeasureHistory()">📋 Ver historial</button>
      <select class="form-select" style="max-width:140px" onchange="switchMeasureGender(this.value)">
        <option value="male" ${gender==='male'?'selected':''}>♂ Hombre</option>
        <option value="female" ${gender==='female'?'selected':''}>♀ Mujer</option>
      </select>
    </div>`;

  // Charts section
  const chartsSection = `
    <div id="measureCharts" class="hidden">
      <div class="section-label mb-3">Progresión de medidas</div>
      <div class="chart-select-row mb-3">
        <select class="form-select exercise-selector" id="measureChartSelector" onchange="renderMeasureChart()">
          ${config.map(m => `<option value="${m.key}">${m.icon} ${m.label}</option>`).join('')}
        </select>
      </div>
      <div class="chart-wrap mb-4">
        <div style="height:220px;position:relative"><canvas id="measureProgressChart"></canvas></div>
      </div>
      <div id="measureHistoryList"></div>
    </div>`;

  container.innerHTML = freqBanner + photoHTML + `
    <div class="card mb-4">
      <div class="font-bold mb-3" style="font-size:15px">📐 Medidas de hoy</div>
      <div class="measure-grid">${inputCards}</div>
      ${saveBtn}
    </div>` + chartsSection;

  // Live delta updates
  config.forEach(m => {
    const inp = document.getElementById('measure-' + m.key);
    if (inp) {
      inp.addEventListener('input', () => {
        const delta = getDelta(m.key, inp.value);
        const el = document.getElementById('delta-' + m.key);
        if (!el || delta === null) return;
        const sign = delta > 0 ? '+' : '';
        const cls = (m.key === 'waist' || m.key === 'bodyfat' || m.key === 'hips' || m.key === 'abdomen')
          ? (delta < 0 ? 'positive' : delta > 0 ? 'negative' : 'neutral')
          : (delta > 0 ? 'positive' : delta < 0 ? 'negative' : 'neutral');
        el.className = `measure-delta ${cls}`;
        el.textContent = `${sign}${delta.toFixed(1)}${m.unit} vs anterior`;
      });
    }
  });
}

window.saveCheckin = function () {
  const onb = getOnboardingData();
  const gender = onb.gender || 'male';
  const config = MEASUREMENTS_CONFIG[gender];
  const data = {};
  let hasAny = false;

  config.forEach(m => {
    const val = document.getElementById('measure-' + m.key)?.value;
    if (val) { data[m.key] = parseFloat(val); hasAny = true; }
  });

  if (!hasAny) { showToast('Ingresa al menos una medida', 'error'); return; }

  // Photos
  const pending = window._pendingPhotos || [];
  const all = getMeasurements();
  const entry = { date: todayStr(), data, photos: pending };

  // Remove existing entry for today if any
  const idx = all.findIndex(e => e.date === todayStr());
  if (idx >= 0) all.splice(idx, 1);
  all.push(entry);
  saveMeasurements(all);
  window._pendingPhotos = [];

  showToast('Check-in guardado ✓', 'success');
  renderMeasurementsView();
};

window.toggleMeasureHistory = function () {
  const el = document.getElementById('measureCharts');
  if (!el) return;
  el.classList.toggle('hidden');
  if (!el.classList.contains('hidden')) {
    renderMeasureChart();
    renderMeasureHistoryList();
  }
};

window.switchMeasureGender = function (gender) {
  const onb = getOnboardingData();
  onb.gender = gender;
  saveOnboardingData(onb);
  renderMeasurementsView();
};

window.renderMeasureChart = function () {
  const canvas = document.getElementById('measureProgressChart');
  if (!canvas || !window.Chart) return;
  const key = document.getElementById('measureChartSelector')?.value || 'weight';
  const all = getMeasurements();
  const data = all.map(e => ({ date: e.date, value: e.data[key] })).filter(d => d.value != null);
  const onb = getOnboardingData();
  const gender = onb.gender || 'male';
  const cfg = MEASUREMENTS_CONFIG[gender].find(m => m.key === key);

  if (window._measureChart) window._measureChart.destroy();
  const isDark = (localStorage.getItem('ft_settings') && JSON.parse(localStorage.getItem('ft_settings')).theme === 'dark');
  const textColor = isDark ? '#A89E88' : '#5C5849';
  const gridColor = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';

  window._measureChart = new Chart(canvas, {
    type: 'line',
    data: {
      labels: data.map(d => formatDateShort(d.date)),
      datasets: [{
        label: cfg?.label || key,
        data: data.map(d => d.value),
        borderColor: cfg?.color || '#F0A835',
        backgroundColor: (cfg?.color || '#F0A835') + '22',
        tension: 0.3, fill: true,
        pointBackgroundColor: cfg?.color || '#F0A835',
        pointRadius: 5, pointHoverRadius: 7,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: textColor } },
        tooltip: {
          callbacks: {
            label: ctx => ` ${ctx.parsed.y} ${cfg?.unit || ''}`
          }
        }
      },
      scales: {
        x: { ticks: { color: textColor }, grid: { color: gridColor } },
        y: { ticks: { color: textColor }, grid: { color: gridColor } }
      }
    }
  });
};

function renderMeasureHistoryList() {
  const container = document.getElementById('measureHistoryList');
  if (!container) return;
  const all = getMeasurements().slice().reverse();
  if (all.length === 0) { container.innerHTML = '<div class="text-sm text-muted">Sin registros.</div>'; return; }

  container.innerHTML = all.map(entry => {
    const keys = Object.keys(entry.data);
    const highlights = keys.slice(0, 5).map(k => {
      const cfg = [...MEASUREMENTS_CONFIG.male, ...MEASUREMENTS_CONFIG.female].find(m => m.key === k);
      return `<span class="checkin-metric">${cfg?.icon || ''} ${cfg?.label || k}: <strong>${entry.data[k]} ${cfg?.unit || ''}</strong></span>`;
    }).join('');
    const photoCount = (entry.photos || []).length;
    return `
      <div class="checkin-card">
        <div class="flex justify-between items-center">
          <div>
            <div class="checkin-date">${formatDate(entry.date)}</div>
            <div class="checkin-metrics">${highlights}</div>
            ${photoCount ? `<div class="text-xs text-muted mt-1">📸 ${photoCount} foto(s)</div>` : ''}
          </div>
          <button class="btn btn-danger btn-sm" onclick="deleteCheckin('${entry.date}')">✕</button>
        </div>
      </div>`;
  }).join('');
}

window.deleteCheckin = function (date) {
  if (!confirm('¿Borrar este check-in?')) return;
  const all = getMeasurements().filter(e => e.date !== date);
  saveMeasurements(all);
  renderMeasurementsView();
  showToast('Check-in eliminado', 'info');
};

// Photos
window._pendingPhotos = [];
window.handlePhotoUpload = function (input) {
  const grid = document.getElementById('photoPendingGrid');
  if (!grid) return;
  const labels = ['Frente', 'Perfil', 'Espalda'];
  Array.from(input.files).forEach((file, i) => {
    const reader = new FileReader();
    reader.onload = e => {
      const idx = window._pendingPhotos.length;
      window._pendingPhotos.push({ base64: e.target.result, label: labels[idx] || `Foto ${idx + 1}` });
      const div = document.createElement('div');
      div.className = 'photo-thumb';
      div.innerHTML = `
        <img src="${e.target.result}" alt="foto" />
        <div class="photo-thumb-label">${labels[idx] || 'Foto'}</div>
        <button class="photo-thumb-delete" onclick="removePendingPhoto(${idx})">✕</button>`;
      grid.appendChild(div);
    };
    reader.readAsDataURL(file);
  });
};
window.removePendingPhoto = function (idx) {
  window._pendingPhotos.splice(idx, 1);
  renderMeasurementsView();
};

function formatDateShort(str) {
  const d = new Date(str + 'T00:00:00');
  return d.toLocaleDateString('es-DE', { day: 'numeric', month: 'short' });
}

// ═══════════════════════════════════════════════
//  NUTRITION MODULE
// ═══════════════════════════════════════════════

const COMMON_FOODS = [
  { name: 'Magerquark (100g)',   kcal: 67,  p: 12,  c: 4,   f: 0.2 },
  { name: 'Skyr (100g)',         kcal: 63,  p: 11,  c: 4,   f: 0.2 },
  { name: 'Whey protein (30g)',  kcal: 120, p: 24,  c: 3,   f: 2   },
  { name: 'Tempeh (100g)',       kcal: 193, p: 19,  c: 9,   f: 11  },
  { name: 'Tofu firme (100g)',   kcal: 76,  p: 8,   c: 2,   f: 4   },
  { name: 'Seitán (100g)',       kcal: 125, p: 25,  c: 4,   f: 1   },
  { name: 'Lentejas cocidas (100g)', kcal: 116, p: 9, c: 20, f: 0.4 },
  { name: 'Garbanzos cocidos (100g)', kcal: 164, p: 9, c: 27, f: 2.6 },
  { name: 'Edamame (100g)',      kcal: 121, p: 11,  c: 9,   f: 5   },
  { name: 'Avena (100g)',        kcal: 379, p: 13,  c: 67,  f: 7   },
  { name: 'Arroz integral cocido (100g)', kcal: 111, p: 2.6, c: 23, f: 0.9 },
  { name: 'Quinoa cocida (100g)', kcal: 120, p: 4.4, c: 22, f: 1.9 },
  { name: 'Leche entera (200ml)', kcal: 130, p: 6.4, c: 9.6, f: 7.2 },
  { name: 'Huevo (1 unidad)',    kcal: 78,  p: 6,   c: 0.6, f: 5   },
  { name: 'Plátano (1 mediano)', kcal: 89,  p: 1.1, c: 23,  f: 0.3 },
  { name: 'Manzana (1 mediana)', kcal: 52,  p: 0.3, c: 14,  f: 0.2 },
  { name: 'Aceite oliva (1 tbsp)', kcal: 119, p: 0, c: 0, f: 13.5 },
  { name: 'Almendras (30g)',     kcal: 174, p: 6,   c: 6,   f: 15  },
  { name: 'Pan integral (1 rebanada)', kcal: 70, p: 3.5, c: 12, f: 1 },
  { name: 'Brócoli (100g)',      kcal: 34,  p: 2.8, c: 7,   f: 0.4 },
];

function getTodayNutrition() {
  const log = getNutritionLog();
  return log[todayStr()] || { foods: [], wearable: {} };
}
function saveTodayNutrition(data) {
  const log = getNutritionLog();
  log[todayStr()] = data;
  saveNutritionLog(log);
}
function calcTotals(foods) {
  return foods.reduce((acc, f) => ({
    kcal: acc.kcal + (f.kcal || 0),
    p:    acc.p    + (f.p    || 0),
    c:    acc.c    + (f.c    || 0),
    fat:  acc.fat  + (f.fat  || 0),
  }), { kcal: 0, p: 0, c: 0, fat: 0 });
}

function renderNutritionView() {
  const container = document.getElementById('nutritionContent');
  if (!container) return;

  const dayData = getTodayNutrition();
  const foods = dayData.foods || [];
  const wearable = dayData.wearable || {};
  const totals = calcTotals(foods);

  // Get targets from routine/phase
  let targets = { kcal: 2200, p: 130, c: 240, fat: 70 };
  if (window.State?.routine) {
    const phase = window.getCurrentPhase ? getCurrentPhase() : null;
    if (phase) {
      targets = { kcal: phase.kcal, p: phase.protein_g, c: phase.carbs_g, fat: phase.fat_g };
    }
  }

  const pctKcal = Math.min(Math.round((totals.kcal / targets.kcal) * 100), 999);
  const pctP = Math.min(Math.round((totals.p / targets.p) * 100), 999);
  const pctC = Math.min(Math.round((totals.c / targets.c) * 100), 999);
  const pctF = Math.min(Math.round((totals.fat / targets.fat) * 100), 999);

  // Food search datalist
  const datalist = `<datalist id="foodSuggestions">
    ${COMMON_FOODS.map(f => `<option value="${f.name}">`).join('')}
  </datalist>`;

  // Food list rows
  const foodRows = foods.map((f, i) => `
    <div class="food-item-row">
      <span>${f.name}</span>
      <span class="font-mono">${f.kcal} kcal</span>
      <span class="font-mono" style="color:#E91E63">${f.p}g P</span>
      <span class="font-mono" style="color:#2196F3">${f.c}g C</span>
      <button class="btn-ghost btn-sm btn" onclick="removeFood(${i})">✕</button>
    </div>`).join('') || '<div class="text-sm text-muted" style="padding:8px 0">Sin alimentos registrados hoy.</div>';

  // Wearable fields
  const wearableHTML = `
    <div class="wearable-section mt-4">
      <div class="font-bold text-sm mb-1">⌚ Datos del wearable <span class="text-xs text-muted">(Huawei Watch, Garmin, Apple Watch…)</span></div>
      <div class="text-xs text-muted mb-2">Copia los totales del día desde tu app (Huawei Health, Garmin Connect, etc.)</div>
      <div class="wearable-grid">
        ${[
          { key: 'steps',       label: 'Pasos',        icon: '👟', unit: '' },
          { key: 'active_kcal', label: 'Kcal activas', icon: '🔥', unit: 'kcal' },
          { key: 'total_kcal',  label: 'TDEE total',   icon: '⚡', unit: 'kcal' },
          { key: 'hr_resting',  label: 'FC reposo',    icon: '❤️', unit: 'bpm' },
          { key: 'sleep_hrs',   label: 'Sueño',        icon: '😴', unit: 'h' },
          { key: 'hrv',         label: 'HRV',          icon: '📈', unit: 'ms' },
        ].map(w => `
          <div class="wearable-stat">
            <div class="wearable-stat-icon">${w.icon}</div>
            <input type="number" step="any"
              class="wearable-stat-value form-input" style="background:transparent;border:none;text-align:center;padding:2px;width:100%"
              value="${wearable[w.key] || ''}" placeholder="—"
              onchange="saveWearableData('${w.key}', this.value)"
            />
            <div class="wearable-stat-label">${w.label}${w.unit ? ' ('+w.unit+')' : ''}</div>
          </div>`).join('')}
      </div>
    </div>`;

  container.innerHTML = `
    ${datalist}
    <div class="card mb-4">
      <div class="font-bold mb-3" style="font-size:15px">🍽️ ${new Date().toLocaleDateString('es-DE',{weekday:'long', day:'numeric', month:'short'})}</div>
      <div class="macro-ring-container">
        <div class="macro-ring">
          <canvas id="macroRingCanvas" width="120" height="120"></canvas>
          <div class="macro-ring-center">
            <div class="macro-ring-kcal">${totals.kcal}</div>
            <div class="macro-ring-label">/ ${targets.kcal} kcal</div>
          </div>
        </div>
        <div class="macro-bars">
          <div class="macro-bar-row">
            <div class="macro-bar-header"><span class="macro-bar-name" style="color:#E91E63">Proteína</span><span class="macro-bar-value">${totals.p}g / ${targets.p}g (${pctP}%)</span></div>
            <div class="macro-bar-track"><div class="macro-bar-fill macro-protein" style="width:${pctP}%"></div></div>
          </div>
          <div class="macro-bar-row">
            <div class="macro-bar-header"><span class="macro-bar-name" style="color:#2196F3">Carbos</span><span class="macro-bar-value">${totals.c}g / ${targets.c}g (${pctC}%)</span></div>
            <div class="macro-bar-track"><div class="macro-bar-fill macro-carbs" style="width:${pctC}%"></div></div>
          </div>
          <div class="macro-bar-row">
            <div class="macro-bar-header"><span class="macro-bar-name" style="color:#FF9800">Grasas</span><span class="macro-bar-value">${totals.fat}g / ${targets.fat}g (${pctF}%)</span></div>
            <div class="macro-bar-track"><div class="macro-bar-fill macro-fat" style="width:${pctF}%"></div></div>
          </div>
        </div>
      </div>
    </div>

    <div class="nutrition-day-input">
      <div class="font-bold mb-3" style="font-size:15px">➕ Agregar alimento</div>
      <div class="quick-add-row">
        <div class="form-group">
          <label class="form-label">Alimento</label>
          <input type="text" list="foodSuggestions" class="form-input" id="foodNameInput"
            placeholder="Buscar o escribe…" onchange="autofillFood(this.value)" />
        </div>
        <div class="form-group">
          <label class="form-label">Kcal</label>
          <input type="number" class="form-input" id="foodKcal" placeholder="0" min="0" />
        </div>
        <div class="form-group">
          <label class="form-label">Prot (g)</label>
          <input type="number" class="form-input" id="foodProtein" placeholder="0" min="0" step="0.1" />
        </div>
        <div class="form-group">
          <label class="form-label">Carbs (g)</label>
          <input type="number" class="form-input" id="foodCarbs" placeholder="0" min="0" step="0.1" />
        </div>
        <div class="form-group">
          <label class="form-label">Grasas (g)</label>
          <input type="number" class="form-input" id="foodFat" placeholder="0" min="0" step="0.1" />
        </div>
        <button class="btn btn-primary" style="align-self:flex-end" onclick="addFoodEntry()">+ Agregar</button>
      </div>

      <div class="divider"></div>
      <div class="section-label">Registrado hoy</div>
      <div id="foodList">${foodRows}</div>

      <div class="flex gap-2 mt-3 flex-wrap">
        <button class="btn btn-secondary btn-sm" onclick="openMacroImport()">📋 Pegar totales de MyFitnessPal / otra app</button>
      </div>

      ${wearableHTML}
    </div>

    <div class="card mt-4" id="nutritionWeekChart">
      <div class="section-label mb-3">Kcal esta semana</div>
      <div style="height:180px;position:relative"><canvas id="nutritionWeekCanvas"></canvas></div>
    </div>`;

  setTimeout(() => {
    renderMacroRing(totals, targets);
    renderNutritionWeekChart();
  }, 50);
}

function renderMacroRing(totals, targets) {
  const canvas = document.getElementById('macroRingCanvas');
  if (!canvas || !window.Chart) return;
  if (window._macroRingChart) window._macroRingChart.destroy();
  const total = totals.p * 4 + totals.c * 4 + totals.fat * 9 || 1;
  window._macroRingChart = new Chart(canvas, {
    type: 'doughnut',
    data: {
      datasets: [{
        data: [totals.p * 4, totals.c * 4, totals.fat * 9],
        backgroundColor: ['#E91E63', '#2196F3', '#FF9800'],
        borderWidth: 0,
        cutout: '72%',
      }]
    },
    options: {
      responsive: false, plugins: { legend: { display: false }, tooltip: { enabled: false } },
    }
  });
}

function renderNutritionWeekChart() {
  const canvas = document.getElementById('nutritionWeekCanvas');
  if (!canvas || !window.Chart) return;
  const log = getNutritionLog();
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const ds = d.toISOString().slice(0, 10);
    const dayFoods = log[ds]?.foods || [];
    days.push({ label: d.toLocaleDateString('es-DE', { weekday: 'short' }), kcal: calcTotals(dayFoods).kcal });
  }
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const textColor = isDark ? '#A89E88' : '#5C5849';
  if (window._nutritionWeekChart) window._nutritionWeekChart.destroy();
  window._nutritionWeekChart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: days.map(d => d.label),
      datasets: [{
        data: days.map(d => d.kcal),
        backgroundColor: days.map((d, i) => i === 6 ? '#F0A835' : 'rgba(240,168,53,0.4)'),
        borderRadius: 4, borderWidth: 0,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: textColor, font: { size: 11 } }, grid: { display: false } },
        y: { ticks: { color: textColor, font: { size: 11 } }, grid: { color: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' } }
      }
    }
  });
}

window.autofillFood = function (name) {
  const found = COMMON_FOODS.find(f => f.name === name);
  if (!found) return;
  document.getElementById('foodKcal').value = found.kcal;
  document.getElementById('foodProtein').value = found.p;
  document.getElementById('foodCarbs').value = found.c;
  document.getElementById('foodFat').value = found.f;
};

window.addFoodEntry = function () {
  const name = document.getElementById('foodNameInput')?.value?.trim();
  const kcal = parseFloat(document.getElementById('foodKcal')?.value) || 0;
  const p    = parseFloat(document.getElementById('foodProtein')?.value) || 0;
  const c    = parseFloat(document.getElementById('foodCarbs')?.value) || 0;
  const fat  = parseFloat(document.getElementById('foodFat')?.value) || 0;
  if (!name) { showToast('Escribe el nombre del alimento', 'error'); return; }
  const day = getTodayNutrition();
  day.foods = day.foods || [];
  day.foods.push({ name, kcal, p, c, fat });
  saveTodayNutrition(day);
  renderNutritionView();
};

window.removeFood = function (idx) {
  const day = getTodayNutrition();
  day.foods.splice(idx, 1);
  saveTodayNutrition(day);
  renderNutritionView();
};

window.saveWearableData = function (key, value) {
  const day = getTodayNutrition();
  day.wearable = day.wearable || {};
  day.wearable[key] = parseFloat(value) || 0;
  saveTodayNutrition(day);
};

window.openMacroImport = function () {
  const result = prompt(
    'Pega los totales del día (formato: kcal proteína carbos grasas)\nEj: 2100 135 230 68\nO solo las kcal totales.'
  );
  if (!result) return;
  const parts = result.trim().split(/\s+/);
  if (parts.length >= 4) {
    const day = getTodayNutrition();
    day.foods = day.foods || [];
    day.foods.push({
      name: 'Importado (total del día)',
      kcal: parseFloat(parts[0]) || 0,
      p: parseFloat(parts[1]) || 0,
      c: parseFloat(parts[2]) || 0,
      fat: parseFloat(parts[3]) || 0,
    });
    saveTodayNutrition(day);
    renderNutritionView();
    showToast('Totales importados ✓', 'success');
  } else {
    showToast('Formato incorrecto. Usa: kcal proteína carbos grasas', 'error');
  }
};

// ═══════════════════════════════════════════════
//  ONBOARDING + PROMPT GENERATOR
// ═══════════════════════════════════════════════

const EQUIPMENT_CATALOG = [
  { id: 'barbell',      label: 'Barra larga',       icon: '🏋️', hasWeight: true,  weightLabel: 'Peso barra (kg)', defaultWeight: 20, hasQty: false },
  { id: 'dumbbells',    label: 'Mancuernas',         icon: '💪', hasWeight: false, hasQty: true,  qtyLabel: 'Pares disponibles' },
  { id: 'ez_bar',       label: 'Barra EZ',           icon: '〰️', hasWeight: true,  weightLabel: 'Peso barra EZ (kg)', defaultWeight: 7.5 },
  { id: 'bench',        label: 'Banco ajustable',    icon: '🪑', hasWeight: false, hasQty: false },
  { id: 'pullup_bar',   label: 'Barra de pull-ups',  icon: '🔝', hasWeight: false, hasQty: false },
  { id: 'squat_rack',   label: 'Rack / Jaula',       icon: '🏗️', hasWeight: false, hasQty: false },
  { id: 'cables',       label: 'Máquina de cables',  icon: '🔗', hasWeight: false, hasQty: false },
  { id: 'resistance_bands', label: 'Bandas de resistencia', icon: '🔴', hasWeight: false, hasBands: true },
  { id: 'kettlebell',   label: 'Kettlebell',         icon: '🔔', hasWeight: false, hasQty: true,  qtyLabel: 'Unidades' },
  { id: 'trx',          label: 'TRX / Anillas',      icon: '⭕', hasWeight: false, hasQty: false },
  { id: 'dip_bars',     label: 'Barras para fondos', icon: '📊', hasWeight: false, hasQty: false },
  { id: 'stationary_bike', label: 'Bicicleta estática', icon: '🚴', hasWeight: false, hasQty: false },
  { id: 'treadmill',    label: 'Cinta de correr',    icon: '🏃', hasWeight: false, hasQty: false },
  { id: 'jump_rope',    label: 'Cuerda de saltar',   icon: '🪢', hasWeight: false, hasQty: false },
  { id: 'foam_roller',  label: 'Foam roller',        icon: '🟧', hasWeight: false, hasQty: false },
  { id: 'ab_wheel',     label: 'Rueda de abdominales', icon: '⚙️', hasWeight: false, hasQty: false },
  { id: 'pull_station', label: 'Estación de dominadas (torre)', icon: '🗼', hasWeight: false, hasQty: false },
  { id: 'yoga_mat',     label: 'Esterilla / Mat',    icon: '🟩', hasWeight: false, hasQty: false },
  { id: 'step',         label: 'Step / Cajón pliométrico', icon: '📦', hasWeight: false, hasQty: false },
  { id: 'battle_ropes', label: 'Battle ropes',       icon: '🌊', hasWeight: false, hasQty: false },
  { id: 'rowing_machine', label: 'Máquina de remo',  icon: '🚣', hasWeight: false, hasQty: false },
  { id: 'smith_machine', label: 'Máquina Smith',     icon: '🔩', hasWeight: false, hasQty: false },
  { id: 'leg_press',    label: 'Prensa de piernas',  icon: '🦵', hasWeight: false, hasQty: false },
  { id: 'lat_pulldown', label: 'Polea lat pulldown', icon: '⬇️', hasWeight: false, hasQty: false },
  { id: 'weight_plates', label: 'Discos / Pesas sueltas', icon: '🥏', hasWeight: false, hasPlates: true },
];

const BAND_RESISTANCES = [
  '5–15 lbs (amarilla/ligera)',
  '15–35 lbs (roja/media)',
  '20–55 lbs (morada/media-fuerte)',
  '50–125 lbs (negra/fuerte)',
  '80–200 lbs (naranja/muy fuerte)',
];

let _onbStep = 1;
const ONBOARDING_STEPS = ['Personal', 'Objetivo', 'Equipamiento', 'Dieta', 'Prompts'];

function renderOnboardingView() {
  const container = document.getElementById('onboardingContent');
  if (!container) return;
  const data = getOnboardingData();

  const steps = ONBOARDING_STEPS.map((s, i) => `
    <div class="onboarding-step ${_onbStep === i+1 ? 'active' : (data['_done_step_'+(i+1)] ? 'done' : '')}"
      onclick="goOnbStep(${i+1})">
      <span class="onboarding-step-num">${data['_done_step_'+(i+1)] ? '✓' : i+1}</span>
      ${s}
    </div>`).join('');

  let stepContent = '';
  if (_onbStep === 1) stepContent = renderOnbPersonal(data);
  if (_onbStep === 2) stepContent = renderOnbGoal(data);
  if (_onbStep === 3) stepContent = renderOnbEquipment(data);
  if (_onbStep === 4) stepContent = renderOnbDiet(data);
  if (_onbStep === 5) stepContent = renderOnbPrompts(data);

  container.innerHTML = `
    <div class="onboarding-steps">${steps}</div>
    <div id="onbStepContent">${stepContent}</div>`;

  // Re-attach equipment chip listeners
  if (_onbStep === 3) attachEquipChipListeners();
}

function renderOnbPersonal(d) {
  return `
    <div class="card">
      <div class="font-bold mb-4" style="font-size:16px">👤 Datos personales</div>
      <div class="grid-2 gap-3 mb-3">
        <div class="form-group"><label class="form-label">Nombre</label>
          <input class="form-input" id="onb_name" value="${d.name||''}" placeholder="Tu nombre" /></div>
        <div class="form-group"><label class="form-label">Edad</label>
          <input class="form-input" type="number" id="onb_age" value="${d.age||''}" placeholder="años" /></div>
        <div class="form-group"><label class="form-label">Peso actual (kg)</label>
          <input class="form-input" type="number" step="0.1" id="onb_weight" value="${d.weight||''}" /></div>
        <div class="form-group"><label class="form-label">Altura (cm)</label>
          <input class="form-input" type="number" id="onb_height" value="${d.height||''}" /></div>
        <div class="form-group"><label class="form-label">% Grasa corporal estimado</label>
          <input class="form-input" type="number" step="0.5" id="onb_bodyfat" value="${d.bodyfat||''}" placeholder="ej: 22" /></div>
        <div class="form-group"><label class="form-label">Género</label>
          <select class="form-select" id="onb_gender">
            <option value="male" ${(d.gender||'male')==='male'?'selected':''}>♂ Hombre</option>
            <option value="female" ${d.gender==='female'?'selected':''}>♀ Mujer</option>
          </select></div>
        <div class="form-group"><label class="form-label">Nivel de entrenamiento</label>
          <select class="form-select" id="onb_level">
            <option value="beginner" ${d.level==='beginner'?'selected':''}>Principiante (< 1 año)</option>
            <option value="intermediate" ${(d.level||'intermediate')==='intermediate'?'selected':''}>Intermedio (1–3 años)</option>
            <option value="advanced" ${d.level==='advanced'?'selected':''}>Avanzado (3+ años)</option>
          </select></div>
        <div class="form-group"><label class="form-label">Días disponibles / semana</label>
          <select class="form-select" id="onb_days">
            ${[3,4,5,6].map(n=>`<option value="${n}" ${d.days==n?'selected':''}>${n} días</option>`).join('')}
          </select></div>
        <div class="form-group"><label class="form-label">Tiempo por sesión (min)</label>
          <select class="form-select" id="onb_session_time">
            ${[30,45,60,75,90].map(n=>`<option value="${n}" ${d.session_time==n?'selected':''}>${n} min</option>`).join('')}
          </select></div>
        <div class="form-group"><label class="form-label">Lesiones o limitaciones</label>
          <input class="form-input" id="onb_injuries" value="${d.injuries||''}" placeholder="Ninguna, o describre" /></div>
      </div>
      <button class="btn btn-primary" onclick="saveOnbStep(1)">Siguiente →</button>
    </div>`;
}

function renderOnbGoal(d) {
  const goals = [
    { id: 'recomposition', label: 'Recomposición', desc: 'Perder grasa y ganar músculo simultáneamente', icon: '⚡' },
    { id: 'bulk',          label: 'Volumen',        desc: 'Ganar masa muscular (superávit calórico)',     icon: '📈' },
    { id: 'cut',           label: 'Definición',     desc: 'Perder grasa manteniendo músculo',            icon: '✂️' },
    { id: 'strength',      label: 'Fuerza',         desc: 'Maximizar fuerza en levantamientos base',     icon: '🏆' },
    { id: 'endurance',     label: 'Resistencia',    desc: 'Mejorar capacidad cardiovascular',            icon: '🏃' },
  ];
  const problem_areas = [
    'Abdomen / barriga', 'Pecho', 'Espalda', 'Glúteos', 'Piernas',
    'Hombros', 'Brazos', 'Postura', 'Ninguna en especial',
  ];

  return `
    <div class="card">
      <div class="font-bold mb-4" style="font-size:16px">🎯 Objetivo principal</div>
      <div class="equipment-selector mb-4" id="goalSelector">
        ${goals.map(g => `
          <div class="equip-chip ${d.goal===g.id?'selected':''}" data-goal="${g.id}" onclick="selectGoal('${g.id}')">
            ${g.icon} ${g.label}<br><span style="font-weight:400;font-size:10px">${g.desc}</span>
          </div>`).join('')}
      </div>
      <div class="form-group mb-3"><label class="form-label">Peso objetivo (kg)</label>
        <input class="form-input" type="number" step="0.5" id="onb_goal_weight" value="${d.goal_weight||''}" placeholder="Ej: 72" /></div>
      <div class="form-group mb-3">
        <label class="form-label">Zona que más quieres mejorar</label>
        <div class="equipment-selector" id="problemAreaSelector">
          ${problem_areas.map(a => `
            <div class="equip-chip ${d.problem_area===a?'selected':''}"
              onclick="selectProblemArea('${a}')">${a}</div>`).join('')}
        </div>
      </div>
      <div class="form-group mb-4"><label class="form-label">Tiempo disponible para el plan (semanas)</label>
        <select class="form-select" id="onb_plan_weeks">
          ${[8,12,16,24].map(n=>`<option value="${n}" ${d.plan_weeks==n?'selected':''}>${n} semanas</option>`).join('')}
        </select></div>
      <button class="btn btn-secondary mr-2" onclick="goOnbStep(1)">← Atrás</button>
      <button class="btn btn-primary" onclick="saveOnbStep(2)">Siguiente →</button>
    </div>`;
}

function renderOnbEquipment(d) {
  const selected = d.equipment_ids || [];
  const extras = d.equipment_extras || {};

  const chips = EQUIPMENT_CATALOG.map(eq => `
    <div class="equip-chip ${selected.includes(eq.id)?'selected':''}"
      data-equip="${eq.id}">${eq.icon} ${eq.label}</div>`).join('');

  // Band resistances
  const bandSection = `
    <div id="bandSection" style="display:${selected.includes('resistance_bands')?'block':'none'}">
      <div class="form-label mt-3 mb-2">Resistencias de tus bandas:</div>
      <div class="equipment-selector">
        ${BAND_RESISTANCES.map((b,i) => {
          const isSelected = (d.bands||[]).includes(b);
          return `<div class="equip-chip ${isSelected?'selected':''}" onclick="toggleBand(this,'${b.replace(/'/g,"\\'")}')">🔴 ${b}</div>`;
        }).join('')}
      </div>
    </div>`;

  // Dumbbells detail
  const dbSection = `
    <div id="dbSection" style="display:${selected.includes('dumbbells')?'block':'none'}">
      <div class="section-label mt-3 mb-2">Detalle mancuernas</div>
      <div class="equip-quantity-row">
        <span>Peso barra de mancuerna (kg):</span>
        <input type="number" step="0.25" class="equip-quantity-input" id="db_bar_weight"
          value="${extras.db_bar_weight||1}" />
      </div>
      <div class="section-label mt-2 mb-2">Discos disponibles (escribe cuántos de cada peso):</div>
      ${[0.5,1,1.25,2,2.5,5,10,15,20].map(w => `
        <div class="equip-quantity-row">
          <span>Discos de ${w}kg:</span>
          <input type="number" min="0" class="equip-quantity-input" id="plate_${w}"
            value="${extras['plate_'+w]||0}" />
        </div>`).join('')}
    </div>`;

  // Barbell detail
  const bbSection = `
    <div id="bbSection" style="display:${selected.includes('barbell')?'block':'none'}">
      <div class="section-label mt-3 mb-2">Detalle barra larga</div>
      <div class="equip-quantity-row">
        <span>Peso de la barra (kg):</span>
        <input type="number" step="0.5" class="equip-quantity-input" id="bar_weight"
          value="${extras.bar_weight||20}" />
      </div>
    </div>`;

  return `
    <div class="card">
      <div class="font-bold mb-2" style="font-size:16px">🏋️ Equipamiento disponible</div>
      <div class="text-xs text-muted mb-4">Selecciona todo lo que tienes. Puedes escribir equipos adicionales abajo.</div>
      <div class="equipment-selector" id="equipSelector">${chips}</div>
      ${bandSection}
      ${dbSection}
      ${bbSection}
      <div class="form-group mt-4">
        <label class="form-label">Equipamiento adicional no listado</label>
        <input class="form-input" id="onb_equip_extra" value="${d.equip_extra_text||''}"
          placeholder="Ej: trampolín, saco de boxeo, anillas de gimnasia…" />
      </div>
      <div class="mt-4">
        <button class="btn btn-secondary mr-2" onclick="goOnbStep(2)">← Atrás</button>
        <button class="btn btn-primary" onclick="saveOnbStep(3)">Siguiente →</button>
      </div>
    </div>`;
}

function renderOnbDiet(d) {
  return `
    <div class="card">
      <div class="font-bold mb-4" style="font-size:16px">🥗 Dieta y alimentación</div>
      <div class="form-group mb-3"><label class="form-label">Tipo de dieta</label>
        <select class="form-select" id="onb_diet">
          ${['Omnívoro','Lacto-vegetariano','Ovo-vegetariano','Vegano','Pescetariano','Sin gluten','Keto / low carb','Otra'].map(t =>
            `<option ${d.diet===t?'selected':''}>${t}</option>`).join('')}
        </select></div>
      <div class="form-group mb-3"><label class="form-label">Alimentos que SÍ disfrutas (separa con comas)</label>
        <textarea class="form-input" id="onb_foods_like" rows="3"
          placeholder="Ej: avena, quark, tempeh, lentejas, quinoa, frutos rojos…">${d.foods_like||''}</textarea></div>
      <div class="form-group mb-3"><label class="form-label">Alimentos que NO comes / nunca comerías</label>
        <textarea class="form-input" id="onb_foods_dislike" rows="2"
          placeholder="Ej: carne, pescado, huevos…">${d.foods_dislike||''}</textarea></div>
      <div class="form-group mb-3"><label class="form-label">Número de comidas al día</label>
        <select class="form-select" id="onb_meals">
          ${[2,3,4,5,6].map(n=>`<option ${d.meals==n?'selected':''}>${n} comidas</option>`).join('')}
        </select></div>
      <div class="form-group mb-4"><label class="form-label">Alergias o intolerancias</label>
        <input class="form-input" id="onb_allergies" value="${d.allergies||''}"
          placeholder="Ninguna, o describe (lactosa, gluten, frutos secos…)" /></div>
      <button class="btn btn-secondary mr-2" onclick="goOnbStep(3)">← Atrás</button>
      <button class="btn btn-primary" onclick="saveOnbStep(4)">Ver mis prompts →</button>
    </div>`;
}

function renderOnbPrompts(d) {
  const PROMPT_TYPES = [
    { id: 'workout',  label: '💪 Plan de entrenamiento',  icon: '🏋️' },
    { id: 'diet',     label: '🥗 Plan de nutrición',       icon: '🍽️' },
    { id: 'problem',  label: '🎯 Zona problema (30 días)',  icon: '🔥' },
    { id: 'plateau',  label: '📊 Romper plateau',          icon: '📈' },
    { id: 'transform',label: '⚡ Transformación 90 días',  icon: '🚀' },
    { id: 'json',     label: '📋 Generar JSON para FitForge', icon: '💻' },
    { id: 'json_diet',label: '🍽️ JSON + Plan nutricional', icon: '💻' },
    { id: 'json_photo',label: '📸 JSON + Análisis de fotos', icon: '📷' },
  ];

  const tabs = PROMPT_TYPES.map(p =>
    `<button class="prompt-tab" onclick="switchPromptType('${p.id}', this)">${p.icon} ${p.label.split(' ').slice(1).join(' ')}</button>`
  ).join('');

  const firstPrompt = buildPrompt('workout', d);

  return `
    <div class="card">
      <div class="font-bold mb-2" style="font-size:16px">🤖 Prompts listos para Claude</div>
      <div class="text-xs text-muted mb-4">Copia el prompt → pégalo en tu chat de Claude → pide también el JSON de rutina para importar en FitForge.</div>
      <div class="prompt-selector-tabs">${tabs}</div>
      <div class="prompt-output-box" id="promptOutput">${firstPrompt}</div>
      <div class="flex gap-2 mt-3 flex-wrap">
        <button class="btn btn-primary" onclick="copyPrompt()">📋 Copiar prompt</button>
        <button class="btn btn-secondary" onclick="goOnbStep(4)">← Editar datos</button>
        <a href="https://claude.ai" target="_blank" class="btn btn-secondary">Abrir Claude →</a>
      </div>
    </div>`;
}

function buildPrompt(type, d) {
  const equipList = (d.equipment_ids || []).map(id => {
    const eq = EQUIPMENT_CATALOG.find(e => e.id === id);
    return eq ? `${eq.icon} ${eq.label}` : id;
  }).join(', ');
  const bandList = (d.bands || []).join(', ');
  const extraEquip = d.equip_extra_text ? `, ${d.equip_extra_text}` : '';
  const fullEquip = [equipList, bandList ? `Bandas: ${bandList}` : '', extraEquip].filter(Boolean).join(' | ');

  const base = `Nombre: ${d.name||'[nombre]'} | Edad: ${d.age||'[edad]'} años | Peso: ${d.weight||'[peso]'}kg | Altura: ${d.height||'[altura]'}cm | % Grasa estimado: ${d.bodyfat||'[%]'}% | Nivel: ${d.level||'intermedio'} | Días/semana: ${d.days||4} | Minutos/sesión: ${d.session_time||60} | Objetivo: ${d.goal||'recomposición'} | Peso objetivo: ${d.goal_weight||'[objetivo]'}kg | Zona a mejorar: ${d.problem_area||'abdomen y glúteos'} | Lesiones: ${d.injuries||'ninguna'} | Dieta: ${d.diet||'lacto-vegetariana'} | Come: ${d.foods_like||'[lista]'} | No come: ${d.foods_dislike||'[lista]'} | Alergias: ${d.allergies||'ninguna'} | Comidas/día: ${d.meals||3} | Equipamiento: ${fullEquip||'[equipamiento]'}`;

  const prompts = {
    workout: `Eres un entrenador personal de élite especializado en transformación corporal con más de 10 años de experiencia y 1000+ clientes transformados.

DATOS DEL CLIENTE:
${base}

TAREA:
Diseña mi plan completo de entrenamiento semanal de ${d.plan_weeks||16} semanas con las siguientes especificaciones:
- Estructura las sesiones en SUPERSERIES siempre que sea posible para maximizar tiempo y densidad metabólica
- Para cada ejercicio indica: series × repeticiones, peso de inicio recomendado, RIR objetivo por fase, equipamiento exacto a usar
- Incluye calentamiento específico (5–10 min) con timers para ejercicios de movilidad
- Incluye rutina postural diaria de 8 min para corregir problemas derivados de trabajo sedentario
- Divide en fases (Adaptación / Construcción / Definición) con calorías y macros exactos por fase
- Aplica doble progresión: cuando se completan todas las series en el rango superior → subir carga

No incluyas ejercicios genéricos. Cada ejercicio debe tener un propósito específico para mi objetivo y mi equipamiento real.`,

    diet: `Eres un nutricionista deportivo especializado en dietas plant-based y body recomposition.

DATOS DEL CLIENTE:
${base}

TAREA:
Diseña un plan nutricional completo que:
- Use ÚNICAMENTE alimentos que disfruto y respete mis restricciones dietéticas
- Alcance exactamente los macros necesarios para mi objetivo con 3 fases progresivas
- Incluya ejemplo de 3 días completos de comidas (desayuno, almuerzo, cena, snacks) con gramos exactos
- Incluya las 10 mejores fuentes de proteína para mi tipo de dieta con cantidad necesaria por día
- Especifique suplementación prioritaria con dosis y timing óptimo
- Sea realista para cocinar en casa con ingredientes disponibles en Alemania / Europa

Hazlo concreto y accionable. No platitudes. Cada comida debe ser algo que realmente quiera comer.`,

    problem: `Eres un especialista en escultura corporal y composición corporal.

DATOS DEL CLIENTE:
${base}

ZONA PROBLEMA: ${d.problem_area || 'abdomen y glúteos'}

TAREA:
Diseña un protocolo intensivo de 30 días específicamente para mejorar visiblemente esta zona:
1. Frecuencia de entrenamiento óptima para esta zona (no arruinando la recuperación global)
2. Los 5 mejores ejercicios para esta zona con mi equipamiento exacto (series, reps, peso de inicio)
3. Ajuste nutricional específico que acelera la mejora en esta zona
4. El error #1 que hace que esta zona tarde el doble en mejorar (y cómo evitarlo)
5. Cómo integrar este protocolo de 30 días en mi plan de entrenamiento actual sin sobreentrenar

Sé directo y específico. Nada genérico.`,

    plateau: `Eres un fisiólogo del ejercicio especializado en periodización y análisis de mesetas de progreso.

DATOS DEL CLIENTE:
${base}

PROBLEMA: Mi progreso ha estancado completamente a pesar de seguir mi rutina de manera consistente.

TAREA:
1. Diagnostica las 5 razones más probables de estancamiento para mi perfil específico
2. Diseña 3 cambios concretos para esta semana que sean suficientemente diferentes para reactivar la adaptación
3. Propón una semana de deload óptima para mi nivel y objetivo
4. Define métricas claras para saber si el plateau se ha roto en 2–3 semanas
5. Indica qué NO debo cambiar (lo que ya estaba funcionando)

Basa el diagnóstico en mi historial real (equipamiento, nivel, tipo de dieta, días de entrenamiento).`,

    transform: `Eres un coach de transformación corporal con un track record verificado de resultados en 90 días.

DATOS DEL CLIENTE:
${base}

TAREA:
Diseña un protocolo de transformación corporal de 90 días dividido en 3 fases de 30 días:

FASE 1 — Fundación (días 1–30):
- Objetivo específico, protocolo de entrenamiento, targets nutricionales, hábito diario no negociable

FASE 2 — Aceleración (días 31–60):
- Cómo escalar desde la fase 1, ajustes de carga y nutrición, señales de que va bien

FASE 3 — Transformación (días 61–90):
- Peak del programa, estrategia de definición/construcción final, cómo mantener los resultados

Para cada fase: training + nutrición + el UNO hábito no negociable que multiplica todo lo demás.
Sé agresivo en resultados pero realista en adherencia.`,

    json: `Eres un experto en fitness y programación web. Necesito que generes un archivo routine.json compatible con FitForge (mi app de tracking de entrenos).

DATOS DEL USUARIO:
${base}

ESTRUCTURA REQUERIDA DEL JSON:
El JSON debe tener exactamente esta estructura:
- profile: { name, age, height_cm, weight_kg, body_fat_pct, goal, training_start (hoy), current_phase, diet_type }
- phases: array de fases con { id, name, weeks[inicio,fin], kcal, protein_g, carbs_g, fat_g, notes }
- weekly_schedule: array de 7 días con { day, session_key }
- routines: array de sesiones con { id, name, full_name, day_label, color_key, warmup[], superseries[] }
  - Cada superserie: { id, label, rest_between_exercises_sec, rest_after_set_sec, tip, exercises[] }
  - Cada ejercicio: { id, name, equipment, muscles_primary[], muscles_secondary[], musclewiki_slug, target_sets, rep_range[min,max], rir_target, default_weight_kg, suggested_range_kg[min,max], weight_note, notes }
- supplements: array con { priority, name, dose, timing }
- postural_routine: { name, duration_min, frequency, exercises[] }

REGLAS:
1. Las sesiones DEBEN estar organizadas en superseries (mínimo 2 ejercicios por superserie)
2. Incluye pesos de inicio recomendados para mi nivel en default_weight_kg
3. Incluye calentamiento específico en warmup[] con duration_sec para ejercicios de movilidad
4. Los musclewiki_slug deben ser: chest, back, shoulders, biceps, triceps, quadriceps, hamstrings, glutes, calves, core
5. Devuelve SOLO el JSON válido, sin markdown, sin explicaciones, sin texto adicional.`,

    json_diet: `[Combina los prompts "Plan de nutrición" + "Generar JSON"] 

PASO 1: Genera primero el plan nutricional completo según mis datos.
PASO 2: Luego genera el routine.json para FitForge con el entrenamiento.

DATOS:
${base}

Para el JSON sigue exactamente la misma estructura requerida del prompt de JSON. Para el plan nutricional, incluye macros por fase, ejemplos de comidas y fuentes de proteína para mi dieta.`,

    json_photo: `Eres un coach de transformación corporal y analista de composición corporal.

DATOS:
${base}

TAREA CON FOTOS:
Voy a adjuntar fotos de mi cuerpo (frente, perfil derecho, espalda) tomadas hoy.

Con las fotos, analiza:
1. Composición corporal visual: distribución de grasa, patrones musculares visibles, asimetrías
2. Postura: desviaciones visibles (anteversión, protracción de hombros, cifosis, etc.)
3. Zonas con mayor potencial de mejora según mi objetivo
4. Ajustes específicos al plan de entrenamiento basados en lo que ves

Luego genera el routine.json para FitForge adaptado a lo que observas en las fotos, siguiendo la estructura estándar. Incluye ejercicios correctivos para los problemas posturales que identifiques.

[ADJUNTA TUS FOTOS: frente, perfil y espalda con buena iluminación, ropa ajustada]`,
  };

  return prompts[type] || prompts.workout;
}

window.switchPromptType = function (type, btn) {
  document.querySelectorAll('.prompt-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  const d = getOnboardingData();
  const el = document.getElementById('promptOutput');
  if (el) el.textContent = buildPrompt(type, d);
};

window.copyPrompt = function () {
  const txt = document.getElementById('promptOutput')?.textContent;
  if (!txt) return;
  navigator.clipboard.writeText(txt).then(() => showToast('Prompt copiado al portapapeles ✓', 'success'));
};

window.selectGoal = function (goalId) {
  document.querySelectorAll('[data-goal]').forEach(el => el.classList.remove('selected'));
  document.querySelector(`[data-goal="${goalId}"]`)?.classList.add('selected');
};
window.selectProblemArea = function (area) {
  document.querySelectorAll('#problemAreaSelector .equip-chip').forEach(el => el.classList.remove('selected'));
  event.target.classList.add('selected');
};

window.toggleBand = function (el, band) {
  el.classList.toggle('selected');
};

window.goOnbStep = function (step) {
  _onbStep = step;
  renderOnboardingView();
};

window.saveOnbStep = function (step) {
  const d = getOnboardingData();
  if (step === 1) {
    d.name = document.getElementById('onb_name')?.value;
    d.age = document.getElementById('onb_age')?.value;
    d.weight = document.getElementById('onb_weight')?.value;
    d.height = document.getElementById('onb_height')?.value;
    d.bodyfat = document.getElementById('onb_bodyfat')?.value;
    d.gender = document.getElementById('onb_gender')?.value;
    d.level = document.getElementById('onb_level')?.value;
    d.days = document.getElementById('onb_days')?.value;
    d.session_time = document.getElementById('onb_session_time')?.value;
    d.injuries = document.getElementById('onb_injuries')?.value;
  } else if (step === 2) {
    d.goal = document.querySelector('[data-goal].selected')?.dataset.goal || d.goal;
    d.goal_weight = document.getElementById('onb_goal_weight')?.value;
    d.problem_area = document.querySelector('#problemAreaSelector .equip-chip.selected')?.textContent?.trim() || d.problem_area;
    d.plan_weeks = document.getElementById('onb_plan_weeks')?.value;
  } else if (step === 3) {
    const chips = document.querySelectorAll('#equipSelector .equip-chip.selected');
    d.equipment_ids = [...chips].map(c => c.dataset.equip);
    d.bands = [...document.querySelectorAll('.equip-chip.selected')].filter(c => BAND_RESISTANCES.includes(c.textContent.replace('🔴 ','').trim())).map(c => c.textContent.replace('🔴 ','').trim());
    d.equip_extra_text = document.getElementById('onb_equip_extra')?.value;
    d.equipment_extras = {
      db_bar_weight: document.getElementById('db_bar_weight')?.value,
      bar_weight: document.getElementById('bar_weight')?.value,
    };
    [0.5,1,1.25,2,2.5,5,10,15,20].forEach(w => {
      d.equipment_extras['plate_'+w] = document.getElementById('plate_'+w)?.value;
    });
  } else if (step === 4) {
    d.diet = document.getElementById('onb_diet')?.value;
    d.foods_like = document.getElementById('onb_foods_like')?.value;
    d.foods_dislike = document.getElementById('onb_foods_dislike')?.value;
    d.meals = document.getElementById('onb_meals')?.value;
    d.allergies = document.getElementById('onb_allergies')?.value;
  }

  d['_done_step_' + step] = true;
  saveOnboardingData(d);
  goOnbStep(step + 1);
  showToast(`Paso ${step} guardado ✓`, 'success');
};

function attachEquipChipListeners() {
  document.querySelectorAll('#equipSelector .equip-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      chip.classList.toggle('selected');
      const id = chip.dataset.equip;
      const bandSec = document.getElementById('bandSection');
      const dbSec = document.getElementById('dbSection');
      const bbSec = document.getElementById('bbSection');
      if (id === 'resistance_bands' && bandSec) bandSec.style.display = chip.classList.contains('selected') ? 'block' : 'none';
      if (id === 'dumbbells' && dbSec) dbSec.style.display = chip.classList.contains('selected') ? 'block' : 'none';
      if (id === 'barbell' && bbSec) bbSec.style.display = chip.classList.contains('selected') ? 'block' : 'none';
    });
  });
}
