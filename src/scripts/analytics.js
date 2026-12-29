// Цели аналитики. Одно и то же событие уходит в Яндекс.Метрику (цель типа
// «JavaScript-событие» с таким же идентификатором) и в Google Analytics.
// Номер счётчика тот же, что в src/layouts/BaseLayout.astro.
const YM_ID = 111825348;

export function goal(name, params) {
  try {
    if (typeof window.ym === 'function') window.ym(YM_ID, 'reachGoal', name, params);
  } catch {}
  try {
    if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
  } catch {}
}
