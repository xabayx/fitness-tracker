# FitForge — Contexto de desarrollo

## Qué es
App de tracking de entrenamiento local-first (HTML/CSS/JS puro + Chart.js). Sin backend. Sin framework. Todo en localStorage. Compatible con GitHub Pages y servidor local.

## Perfil del usuario
- **Nombre:** Abay
- **Edad:** 37 | **Altura:** 171 cm | **Peso:** 69.4 kg | **Grasa:** ~24%
- **Patrón:** Skinny-fat androide. Objetivo: **recomposición corporal**
- **Dieta:** Lacto-vegetariano (sin carne, pescado ni huevos. Sí lácteos)
- **Vive en:** Alemania. Trabajo sedentario (home office)
- **Equipamiento:** Barra larga (~1kg) + discos (máx ~36kg cargada), 4 mancuernas ajustables (máx 15kg c/u), banco ajustable, barra de pull-ups, bandas (5–15 / 15–35 / 20–55 / 50–125 lbs), bicicleta estática, cuerda de saltar

## Plan de entrenamiento activo
- **16 semanas, 3 fases** (Adaptación sem 1–4, Construcción 5–10, Definición 11–16)
- **Split:** Lunes PUSH / Martes CARDIO / Miércoles PULL / Jueves OFF / Viernes LEGS / Sábado CARDIO / Domingo OFF
- Todas las sesiones organizadas en **superseries** (sin descanso entre ejercicios del par, 90s después)
- Pesos registrados del primer entrenamiento real (Excel):
  - Bench press: 12.5kg/mancuerna (series: 12, 11, 9, 9 reps)
  - Press inclinado: 12.5kg/mancuerna
  - Press militar: 7.5kg/mancuerna
  - Elevaciones laterales: 5kg/mancuerna
  - Pushdown banda: 4 bandas por lado
  - Flexiones diamante (rodillas): peso corporal

## Estructura de archivos
```
fitness-tracker/
├── index.html       (215 líneas) — shell + 10 vistas
├── app.js           (1429 líneas) — lógica principal
├── modules.js       (1192 líneas) — medidas + nutrición + onboarding
├── styles.css       (915 líneas)  — design system dark/light
├── start.bat        — arranca servidor local Windows (doble clic)
├── start.sh         — arranca servidor local Mac/Linux
├── README.md        — instrucciones GitHub Pages
└── data/
    └── routine.json — rutina completa de Abay con pesos reales
```

## Vistas implementadas (nav tabs)
1. **Hoy** — sesión del día con superseries, calentamiento, timers, log de series
2. **Dashboard** — stats generales, fase actual, macros, gráfica de volumen
3. **Historial** — todas las sesiones con detalle expandible
4. **Stats** — gráficas de volumen y progresión por ejercicio
5. **📐 Medidas** — check-in corporal con fotos, deltas, gráficas (hombre/mujer)
6. **🍽️ Nutrición** — macros diarios, alimentos, wearable (Huawei Watch), semana
7. **Rutinas** — visualización + import/export JSON
8. **🤖 Prompts** — onboarding 4 pasos + generador de 8 prompts para Claude
9. **Perfil** — datos personales + suplementos
10. **⚙️ Settings** — tema, audio, playlists Spotify/YouTube, datos

## Features principales
- **Superseries** con tip, descanso configurable, timer opcional por superserie
- **Calentamiento** con countdown por ejercicio
- **Log de series:** peso / reps / RIR / notas → localStorage automático
- **Timer de sesión** (start/pause/finish) + timer de descanso flotante (visual + audio)
- **Audio** Web Audio API (4 tipos beep: set done, rest done, countdown, session end) — apagable en settings
- **Progresión de cargas:** pesos del Excel precargados + rango sugerido visible
- **Links por ejercicio:** MuscleWiki 🦾 / TikTok 📱 / YouTube ▶
- **Renombrar ejercicio** inline con ✏️
- **Dark/Light mode** con tokens CSS
- **Import/Export JSON** de rutinas completas
- **Playlists de música** guardadas (Spotify/YouTube) — abre en nueva pestaña
- **Medidas corporales:** 15 medidas hombre / 15 mujer, fotos base64, historial, gráficas Chart.js
- **Nutrición:** 20 alimentos lacto-vegetarianos con autofill, donut macros, semana chart, wearable
- **Generador de prompts:** onboarding con 24 equipos seleccionables, 8 tipos de prompts pre-llenados con datos reales del usuario

## Stack técnico
- Vanilla JS (ES6+, no framework)
- Chart.js 4.4.1 (CDN)
- Google Fonts: Space Grotesk + Space Mono (CDN)
- Web Audio API para beeps
- localStorage para todo (logs, settings, medidas, nutrición, onboarding)
- JSON externo para rutinas (requiere servidor HTTP — no funciona como file://)
- Compatible: GitHub Pages, Python http.server, VS Code Live Server

## Cómo arrancar local
```bash
# Windows: doble clic en start.bat
# Mac/Linux:
chmod +x start.sh && ./start.sh
# Manual:
python3 -m http.server 8080
# → http://localhost:8080
```

## Estructura del routine.json
```json
{
  "profile": { "name", "age", "height_cm", "weight_kg", "body_fat_pct", "goal", 
               "training_start", "current_phase", "diet_type", "equipment", "equipment_details" },
  "phases": [{ "id", "name", "weeks":[start,end], "kcal", "protein_g", "carbs_g", "fat_g", "notes" }],
  "weekly_schedule": [{ "day", "session_key" }],
  "routines": [{
    "id", "name", "full_name", "day_label", "color_key",
    "warmup": [{ "name", "duration_sec" | "sets"+"reps", "notes" }],
    "superseries": [{
      "id", "label", "rest_between_exercises_sec", "rest_after_set_sec", "tip",
      "exercises": [{
        "id", "name", "equipment",
        "muscles_primary":[], "muscles_secondary":[],
        "musclewiki_slug",
        "target_sets", "rep_range":[min,max], "rir_target",
        "default_weight_kg", "suggested_range_kg":[min,max],
        "weight_note", "notes"
      }]
    }]
  }],
  "supplements": [{ "priority", "name", "dose", "timing" }],
  "postural_routine": { "name", "duration_min", "frequency", "exercises":[] }
}
```

## Funciones globales clave (window.*)
### app.js exports
- `switchView(view)` — navegar entre vistas
- `showToast(msg, type)` — notificaciones ('success'|'error'|'info')
- `todayStr()` — fecha YYYY-MM-DD
- `formatDate(str)` — fecha legible
- `formatDuration(secs)` — MM:SS
- `getCurrentPhase()` — fase activa del plan
- `getLog()` — historial completo de sesiones
- `startRestTimer(seconds)` — arrancar timer de descanso
- `toggleTheme()` — cambiar dark/light
- `State` — estado global {routine, today, settings, charts}

### modules.js exports (window.*)
- `onModuleView(view)` — llamada desde switchView para inicializar módulos
- `saveCheckin()` — guardar medidas corporales
- `renderMeasureChart()` — actualizar gráfica de medidas
- `addFoodEntry()` — agregar alimento al log diario
- `saveOnbStep(step)` — guardar paso del onboarding
- `copyPrompt()` — copiar prompt generado al portapapeles
- `switchPromptType(type, btn)` — cambiar tipo de prompt

## LocalStorage keys
- `ft_logs` — historial de sesiones `{ "YYYY-MM-DD": { exerciseKey: [{weight,reps,rir,done,notes}], _meta: {...} } }`
- `ft_measurements` — array de check-ins `[{ date, data:{key:value}, photos:[{base64,label}] }]`
- `ft_nutrition` — log nutricional `{ "YYYY-MM-DD": { foods:[{name,kcal,p,c,fat}], wearable:{} } }`
- `ft_settings` — `{ theme, audioEnabled, audioVolume, restDuration, playlists, userName }`
- `ft_onboarding` — datos del perfil del usuario para generador de prompts
- `ft_routine_override` — rutina importada via JSON (override del archivo externo)
- `ft_ex_overrides` — nombres de ejercicios renombrados `{ logKey: newName }`

## Pendiente / próximos pasos sugeridos
- [ ] PWA (manifest.json + service worker para offline real)
- [ ] Sincronización multi-dispositivo (Cloudflare D1 o KV)
- [ ] Modo HIIT con intervalos configurables
- [ ] Calculadora de 1RM (Epley/Brzycki) desde el log
- [ ] Exportar progreso como imagen/PDF para compartir
- [ ] Notificaciones push para recordatorios de entrenamiento
- [ ] Integración con WorldPulse (proyecto Next.js/Cloudflare existente de Abay)
- [ ] Gráfica de evolución corporal con fotos comparativas (before/after slider)
- [ ] Modo entrenamiento en pantalla completa (sin distracciones)
- [ ] Plantillas de rutinas adicionales (Full Body, Upper/Lower, etc.)

## Notas importantes para el próximo chat
1. **El proyecto ya funciona** — pasar los 7 archivos al nuevo chat o clonar desde GitHub
2. Los archivos se editan con `str_replace` o Python inline, nunca reescribir archivos completos
3. Siempre verificar con `node --input-type=module` antes de declarar done
4. Copiar cambios a `/mnt/user-data/outputs/fitness-tracker/` al final
5. Abay prefiere edits quirúrgicos sobre rewrites, respuestas concisas, y que se le indique línea exacta o snippet para cada cambio
6. Idioma de trabajo: español
