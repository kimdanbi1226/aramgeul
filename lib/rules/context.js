// Deliberately bounded surface contexts; no general semantic inference.
const pairs = [
  ['옷을 달인', '옷을 다린'], ['약을 다린', '약을 달인'],
  ['우표를 부친', '우표를 붙인'], ['밥을 앉힌', '밥을 안친']
];
// Only complete, explicitly supported inflections; never match a word prefix.
export function contextEdits(text) {
  const edits = [];
  for (const [wrong, right] of pairs) {
    for (const ending of ['다', '다.', '다고', '다면']) {
      const surface = wrong + ending;
      for (const match of text.matchAll(new RegExp(surface.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gu'))) {
        const start = match.index, end = start + surface.length;
        if (/[\p{L}\p{N}_]/u.test(text[start-1] || '') || /[\p{L}\p{N}_]/u.test(text[end] || '')) continue;
        edits.push({start, end, replacement: right + ending});
      }
    }
  }
  return edits.sort((a,b)=>a.start-b.start || b.end-a.end);
}
const groups = [
  {forms:['다리다','달이다'], reason:'옷이나 천을 펴는 뜻과 약재 등을 끓이는 뜻을 구별해야 합니다.'},
  {forms:['부치다','붙이다'], reason:'보내는 뜻과 붙게 하는 뜻 등을 문맥으로 구별해야 합니다.'},
  {forms:['늘이다','늘리다'], reason:'길이와 수량 등 의미를 구별해야 합니다.'},
  {forms:['안치다','앉히다'], reason:'솥에 재료를 넣는 뜻과 앉게 하는 뜻을 구별해야 합니다.'},
  {forms:['이따가','있다가'], reason:'시간 부사와 상태 유지의 의미를 구별해야 합니다.'}
];
export function isolatedContext(text) {
  const word = text.trim().replace(/[.!?。！？]$/u,'');
  return groups.find(group => group.forms.includes(word)) || null;
}
