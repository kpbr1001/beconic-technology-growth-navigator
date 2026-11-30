// 판정 엔진 — 순수 함수(브라우저·Node 공용). 화면·AI는 판정 결과를 바꾸지 못한다.
// 삼값 논리: TRUE / FALSE / UNKNOWN. 입력이 없거나 '모름'이면 UNKNOWN(FALSE로 취급하지 않음).
// 규칙 DSL: {all:[…]} {any:[…]} {not:expr} {field, op, value}. 허용 연산자만 쓰고 eval은 쓰지 않는다.

export const T = 'TRUE';
export const F = 'FALSE';
export const U = 'UNKNOWN';

export const OPS = Object.freeze(['eq', 'ne', 'in', 'nin', 'gte', 'lt']);
export const ACTIVE_STATUSES = Object.freeze(['verified', 'approved']);
export const OUTCOME = Object.freeze({ APPLIES: 'applies', REVIEW: 'review', NOT_APPLICABLE: 'not_applicable' });

/** 인원 구간 → 최소·최대(포함). '모름'이면 null. 300명 초과는 범위 밖. */
export const EMPLOYEE_BANDS = Object.freeze({
  '0': [0, 0], '1-4': [1, 4], '5-9': [5, 9], '10-29': [10, 29], '30-49': [30, 49],
  '50-99': [50, 99], '100-299': [100, 299], '300': [300, 300], 'over300': [301, Infinity]
});

const isUnknown = (v) => v === undefined || v === null || v === '' || v === 'unknown';

function rangeOf(profile, field) {
  const v = profile[field];
  if (field === 'employees') return isUnknown(v) ? null : (EMPLOYEE_BANDS[v] || null);
  if (typeof v === 'number') return [v, v];
  return null;
}

/** 단일 비교 — 결과는 T/F/U */
export function compare(profile, { field, op, value }) {
  if (!OPS.includes(op)) throw new Error(`허용되지 않은 연산자: ${op}`);
  if (field === 'employees' || typeof profile[field] === 'number') {
    const r = rangeOf(profile, field);
    if (!r) return U;
    const [min, max] = r;
    if (op === 'gte') return min >= value ? T : max < value ? F : U;
    if (op === 'lt') return max < value ? T : min >= value ? F : U;
    if (op === 'eq') return min === value && max === value ? T : (value < min || value > max) ? F : U;
    if (op === 'ne') return min === value && max === value ? F : (value < min || value > max) ? T : U;
    throw new Error(`범위 필드에 쓸 수 없는 연산자: ${op}`);
  }
  const v = profile[field];
  if (isUnknown(v)) return U;
  const list = Array.isArray(value) ? value : [value];
  switch (op) {
    case 'eq': return v === value ? T : F;
    case 'ne': return v !== value ? T : F;
    case 'in': return list.includes(v) ? T : F;
    case 'nin': return list.includes(v) ? F : T;
    default: throw new Error(`문자열 필드에 쓸 수 없는 연산자: ${op}`);
  }
}

/** 삼값 논리 평가 */
export function evaluate(expr, profile) {
  if (expr === null || expr === undefined) return T;
  if (expr.all) {
    const r = expr.all.map((e) => evaluate(e, profile));
    return r.includes(F) ? F : r.includes(U) ? U : T;
  }
  if (expr.any) {
    const r = expr.any.map((e) => evaluate(e, profile));
    return r.includes(T) ? T : r.includes(U) ? U : F;
  }
  if (expr.not !== undefined) {
    const r = evaluate(expr.not, profile);
    return r === T ? F : r === F ? T : U;
  }
  if (expr.field) return compare(profile, expr);
  throw new Error('알 수 없는 규칙 식');
}

/** 식 안에서 UNKNOWN을 만든 입력 필드 목록(추가 질문 대상) */
export function unknownFields(expr, profile, out = new Set()) {
  if (!expr) return out;
  if (expr.all) expr.all.forEach((e) => unknownFields(e, profile, out));
  else if (expr.any) expr.any.forEach((e) => unknownFields(e, profile, out));
  else if (expr.not !== undefined) unknownFields(expr.not, profile, out);
  else if (expr.field && compare(profile, expr) === U) out.add(expr.field);
  return out;
}

/** 식이 참조하는 필드 */
export function fieldsOf(expr, out = new Set()) {
  if (!expr) return out;
  if (expr.all) expr.all.forEach((e) => fieldsOf(e, out));
  else if (expr.any) expr.any.forEach((e) => fieldsOf(e, out));
  else if (expr.not !== undefined) fieldsOf(expr.not, out);
  else if (expr.field) out.add(expr.field);
  return out;
}

/**
 * 규칙 하나의 적용 판정.
 * 반환: { outcome: applies|review|not_applicable, why: 문자열[], missing: 필드[] }
 */
export function judgeRule(rule, profile) {
  const applies = evaluate(rule.appliesWhen, profile);
  const review = rule.reviewWhen ? evaluate(rule.reviewWhen, profile) : F;
  const why = [];
  const missing = new Set();

  // 1) 명확한 예외가 적용되면 그 결과(미적용/확인 필요)
  let exceptionUnknown = null;
  if (applies !== F) {
    for (const ex of rule.exceptions || []) {
      const r = evaluate(ex.when, profile);
      if (r === T) return { outcome: ex.outcome === 'review' ? OUTCOME.REVIEW : OUTCOME.NOT_APPLICABLE, why: [ex.note], missing: [] };
      if (r === U) { exceptionUnknown = ex; unknownFields(ex.when, profile, missing); }
    }
  }
  // 2) 확인 필요 조건(예외 기준 미대조·간이과세 등)
  if (review === T) return { outcome: OUTCOME.REVIEW, why: [rule.reviewNote || '추가 확인이 필요해요.'], missing: [] };
  if (applies === T) {
    if (rule.obligationType === 'NEEDS_REVIEW') return { outcome: OUTCOME.REVIEW, why: [rule.reviewNote || '적용 기준 확인이 필요해요.'], missing: [] };
    if (exceptionUnknown) return { outcome: OUTCOME.REVIEW, why: [`예외 해당 여부를 알 수 없어요: ${exceptionUnknown.note}`], missing: [...missing] };
    return { outcome: OUTCOME.APPLIES, why, missing: [] };
  }
  if (applies === U || review === U) {
    unknownFields(rule.appliesWhen, profile, missing);
    if (rule.reviewWhen) unknownFields(rule.reviewWhen, profile, missing);
    return { outcome: OUTCOME.REVIEW, why: ['적용 여부를 판단할 정보가 부족해요.'], missing: [...missing] };
  }
  return { outcome: OUTCOME.NOT_APPLICABLE, why: ['입력하신 조건에서는 적용 대상이 아니에요.'], missing: [] };
}

/** 운영 판정에 쓰는 규칙만(초안·만료 규칙은 판정 경로에서 제외) */
export function activeRules(rules, { includeRecommended = true } = {}) {
  return rules.filter((r) => ACTIVE_STATUSES.includes(r.status) && (includeRecommended || r.obligationType !== 'RECOMMENDED'));
}

export const isLegal = (r) => r.obligationType !== 'RECOMMENDED';

/** 시뮬레이션용 가정 프로필(개업 후·첫 채용·인원 증가) */
export function withAssumption(profile, patch) { return { ...profile, ...patch }; }

/**
 * 전체 판정. 예비창업이면 '개업 후 생길 의무', 직원이 없으면 '첫 채용 때 생길 의무',
 * 직원이 있으면 '인원이 늘 때 생길 의무'를 가정 프로필로 따로 계산한다(현재 집계에는 넣지 않음).
 */
export function judgeAll(rules, profile) {
  const list = activeRules(rules);
  const current = list.map((rule) => ({ rule, ...judgeRule(rule, profile) }));
  const nowIds = new Set(current.filter((x) => x.outcome !== OUTCOME.NOT_APPLICABLE).map((x) => x.rule.id));
  const stages = [];
  const addStage = (key, label, patch) => {
    const p = withAssumption(profile, patch);
    const items = list.filter((r) => isLegal(r) && !nowIds.has(r.id)).map((rule) => ({ rule, ...judgeRule(rule, p) }))
      .filter((x) => x.outcome === OUTCOME.APPLIES);
    items.forEach((x) => nowIds.add(x.rule.id));
    stages.push({ key, label, items });
  };
  const band = EMPLOYEE_BANDS[profile.employees];
  if (profile.stage === 'pre') addStage('open', '개업하면', { stage: 'operating' });
  const base = profile.stage === 'pre' ? { stage: 'operating' } : {};
  if (!band || band[1] === 0) addStage('hire', '첫 직원을 채용하면', { ...base, employees: '1-4', familyOnly: 'no', longTenure: 'no' });
  for (const [key, b, label] of [['5', '5-9', '상시 5명 이상이 되면'], ['10', '10-29', '상시 10명 이상이 되면'], ['30', '30-49', '상시 30명 이상이 되면'], ['50', '50-99', '상시 50명 이상이 되면'], ['100', '100-299', '상시 100명 이상이 되면']]) {
    if (!band || band[0] < EMPLOYEE_BANDS[b][0]) addStage(key, label, { ...base, employees: b, familyOnly: 'no' });
  }
  return { current, upcoming: stages.filter((s) => s.items.length) };
}
