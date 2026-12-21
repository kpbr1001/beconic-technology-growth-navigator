// 재진단 비교 — 이 브라우저에 남긴 지난 결과(대표님이 켠 경우만)와 지금 결과를 비교한다.
// 기록에는 회사명·입력 답변 원문을 넣지 않고, 진단일·버전·집계 수·규칙별 상태만 담는다.
export const HISTORY_KEY = 'beconic-l4-history-v1';
export const HISTORY_MAX = 6; // 최근 6회
export const HISTORY_DAYS = 365; // 1년 지나면 삭제
export const REDIAGNOSE_DAYS = 90; // BECONIC 31 재진단 권장 주기(법정 주기 아님)

/** 결과 → 기록 한 건 */
export function snapshot(model) {
  const c = model.counts;
  return {
    date: model.meta.today, appVersion: model.meta.appVersion, rulesetVersion: model.meta.rulesetVersion,
    counts: { A: c.A, C: c.C, P: c.P, N: c.N, U: c.U, D: c.D, review: c.review },
    confirm: model.rates.confirm,
    status: Object.fromEntries(model.items.filter((x) => x.legal && x.outcome !== 'not_applicable').map((x) => [x.id, x.outcome === 'review' ? 'review' : x.deepPending ? 'deep' : (x.status || 'none')]))
  };
}

/** 기록 목록에 오늘 결과를 넣는다(같은 날은 덮어씀, 오래된 것 정리) */
export function addSnapshot(list, snap, today) {
  const cutoff = Date.parse(today) - HISTORY_DAYS * 864e5;
  const keep = (list || []).filter((s) => s && s.date && s.date !== snap.date && Date.parse(s.date) >= cutoff);
  return [...keep, snap].sort((a, b) => a.date.localeCompare(b.date)).slice(-HISTORY_MAX);
}

const titleOf = (model, id) => model.items.find((x) => x.id === id)?.rule.title || id;

/** 지난 기록(오늘 이전 가장 최근) 대비 변화 */
export function compare(list, model) {
  const prev = [...(list || [])].filter((s) => s.date < model.meta.today).sort((a, b) => b.date.localeCompare(a.date))[0];
  if (!prev) return null;
  const now = snapshot(model);
  const ids = new Set([...Object.keys(prev.status), ...Object.keys(now.status)]);
  const improved = []; const worse = []; const added = []; const removed = [];
  const rank = { done: 3, partial: 2, no: 1 };
  for (const id of ids) {
    const a = prev.status[id]; const b = now.status[id];
    if (a === undefined) { added.push(titleOf(model, id)); continue; }
    if (b === undefined) { removed.push(id); continue; }
    if (b === 'done' && a !== 'done') improved.push(titleOf(model, id));
    else if (rank[a] && rank[b] && rank[b] < rank[a]) worse.push(titleOf(model, id));
    else if (a === 'done' && b !== 'done') worse.push(titleOf(model, id));
  }
  const days = Math.round((Date.parse(model.meta.today) - Date.parse(prev.date)) / 864e5);
  return {
    prevDate: prev.date, days, sameRules: prev.rulesetVersion === now.rulesetVersion,
    delta: { confirm: prev.confirm === null || now.confirm === null ? null : Math.round((now.confirm - prev.confirm) * 10) / 10,
      C: now.counts.C - prev.counts.C, N: now.counts.N - prev.counts.N, A: now.counts.A - prev.counts.A, U: now.counts.U - prev.counts.U },
    prev: { confirm: prev.confirm, C: prev.counts.C, A: prev.counts.A, N: prev.counts.N },
    improved, worse, added, removedCount: removed.length
  };
}

/** 재진단 날짜(오늘 + 90일, YYYY-MM-DD) */
export function rediagnoseDate(today, days = REDIAGNOSE_DAYS) {
  return new Date(Date.parse(today) + days * 864e5).toISOString().slice(0, 10);
}

/** 캘린더 파일(.ics) — 일정 제목·날짜·진단 주소만 담는다 */
export function icsText({ date, url, title }) {
  const d = date.replaceAll('-', '');
  const stamp = `${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`;
  const esc = (s) => s.replace(/[\\;,]/g, (m) => `\\${m}`).replace(/\n/g, '\\n');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BECONIC//L4//KO', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:l4-rediagnose-${d}@beconic`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${d}`, `SUMMARY:${esc(title)}`,
    `DESCRIPTION:${esc(`지난 진단 뒤 ${REDIAGNOSE_DAYS}일이 지났어요. 같은 조건으로 다시 진단해 변화를 확인하세요. ${url}`)}`, `URL:${url}`,
    'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
