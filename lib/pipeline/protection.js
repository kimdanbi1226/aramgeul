// Conservative protection: never apply an unlocatable edit to protected text.
export function protectedRanges(input, terms = []) {
  const ranges = [];
  const patterns = [/https?:\/\/[^\s<>"'가-힣]+/giu, /\bwww\.[^\s<>"'가-힣]+/giu, /[\w.+-]+@[\w.-]+\.[a-z]{2,}/giu, /`[^`\r\n]+`/gu, /\b[A-Za-z][A-Za-z0-9_-]*\b/g, /\d+(?:[.,]\d+)*/g];
  for (const pattern of patterns) for (const match of input.matchAll(pattern)) ranges.push({start:match.index,end:match.index+match[0].length});
  for (const term of terms) {
    if (typeof term !== 'string' || !term.trim() || term.length > 100) continue;
    let pos = 0;
    while ((pos = input.indexOf(term,pos)) !== -1) { ranges.push({start:pos,end:pos+term.length}); pos += term.length; }
  }
  return ranges;
}
export function protectCandidate(input, candidate, ranges) {
  if (!candidate || candidate.revised === input || !ranges.length) return {candidate, blocked:false};
  const edits = [...(candidate.edits || [])].sort((a,b)=>a.start-b.start);
  let cursor=0, reconstructed='';
  const valid = edits.length && edits.every(e=>Number.isInteger(e.start)&&Number.isInteger(e.end)&&e.start>=0&&e.end>=e.start&&e.end<=input.length&&typeof e.replacement==='string');
  if (valid) {
    for (const e of edits) {
      if(e.start<cursor) return withheld();
      reconstructed += input.slice(cursor,e.start)+e.replacement; cursor=e.end;
    }
    reconstructed += input.slice(cursor);
  }
  if (!valid || reconstructed !== candidate.revised) return withheld();
  const kept=edits.filter(e=>!ranges.some(r=>e.start===e.end ? e.start>r.start&&e.start<r.end : e.start<r.end&&e.end>r.start));
  if(kept.length===edits.length) return {candidate,blocked:false};
  let revised=input;
  for(const e of [...kept].reverse()) revised=revised.slice(0,e.start)+e.replacement+revised.slice(e.end);
  return {candidate:{...candidate,revised,edits:kept,decision:revised===input?'VALID':'CORRECTION'},blocked:true};
  function withheld(){return {candidate:{...candidate,revised:input,edits:[],decision:'VALID'},blocked:true};}
}
