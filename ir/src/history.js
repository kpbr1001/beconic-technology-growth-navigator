// 재진단 비교 — 대표님이 켠 경우에만 이 브라우저에 지난 결과를 남기고, 지금 결과와 비교한다.
// 기록에는 회사명·답변 원문·재무 금액을 넣지 않고 진단일·버전·점수·영역 점수만 담는다.
export const HISTORY_KEY = 'beconic-ir:history-v1';
export const HISTORY_ON_KEY = 'beconic-ir:history-on';
export const HISTORY_MAX = 6; // 최근 6회
export const HISTORY_DAYS = 365; // 1년 지나면 삭제
export const REDIAGNOSE_DAYS = 90; // 재진단 권장 주기(BECONIC 31 기준, 법정 주기 아님)

export function snapshot(r, { date, appVersion, model }) {
  return {
    date, appVersion, model, stage: r.stage, overall: r.overall, grade: r.grade?.g || null,
    cats: Object.fromEntries(Object.values(r.cats).map((c) => [c.id, c.score])),
    lenses: Object.fromEntries(r.lenses.map((l) => [l.id, l.score])),
    finYears: r.fin.years || 0, flags: r.flags.length, ready: r.dataRoom.filter((d) => d.state === 'ready').length,
  };
}
export function addSnapshot(list, snap) {
  const cutoff = Date.parse(snap.date) - HISTORY_DAYS * 864e5;
  const keep = (Array.isArray(list) ? list : []).filter((s) => s && s.date && s.date !== snap.date && Date.parse(s.date) >= cutoff);
  return [...keep, snap].sort((a, b) => a.date.localeCompare(b.date)).slice(-HISTORY_MAX);
}
/** 오늘 이전 가장 최근 기록 대비 변화 */
export function compare(list, now) {
  const prev = (Array.isArray(list) ? list : []).filter((s) => s.date < now.date).sort((a, b) => b.date.localeCompare(a.date))[0];
  if (!prev) return null;
  const d = (a, b) => (typeof a === 'number' && typeof b === 'number' ? b - a : null);
  const cats = Object.keys(now.cats).map((id) => ({ id, prev: prev.cats?.[id] ?? null, now: now.cats[id], delta: d(prev.cats?.[id], now.cats[id]) }));
  return {
    prevDate: prev.date, days: Math.round((Date.parse(now.date) - Date.parse(prev.date)) / 864e5), sameModel: prev.model === now.model, sameStage: prev.stage === now.stage,
    overall: { prev: prev.overall, now: now.overall, delta: d(prev.overall, now.overall) }, gradePrev: prev.grade,
    cats, improved: cats.filter((c) => c.delta > 0).sort((a, b) => b.delta - a.delta), worse: cats.filter((c) => c.delta < 0).sort((a, b) => a.delta - b.delta),
    flags: { prev: prev.flags, now: now.flags }, ready: { prev: prev.ready, now: now.ready }, finYears: { prev: prev.finYears, now: now.finYears },
  };
}
export const rediagnoseDate = (today, days = REDIAGNOSE_DAYS) => new Date(Date.parse(today) + days * 864e5).toISOString().slice(0, 10);
/** 캘린더 파일(.ics) — 일정 제목·날짜·진단 주소만 담는다 */
export function icsText({ date, url, title }) {
  const d = date.replaceAll('-', ''); const stamp = `${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`;
  const e = (s) => s.replace(/[\\;,]/g, (m) => `\\${m}`).replace(/\n/g, '\\n');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BECONIC//IR//KO', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:ir-rediagnose-${d}@beconic`, `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${d}`, `SUMMARY:${e(title)}`, `DESCRIPTION:${e(`지난 IR 진단 뒤 ${REDIAGNOSE_DAYS}일이 지났어요. 같은 조건으로 다시 진단해 변화를 확인하세요. ${url}`)}`, `URL:${url}`,
    'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
