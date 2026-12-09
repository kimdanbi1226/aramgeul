import { protectedRanges } from './protection.js';
import { academicProtectedRanges } from './academic.js';
const concise=[['사전에 미리','미리'],['향후 앞으로','앞으로'],['다시 재검토','재검토'],['서로 상호 협력','상호 협력'],['기존에 이미','이미'],['그 이유는 바로','그 이유는']];
const formal=[['알려 주세요.','안내해 주시기 바랍니다.'],['확인해 주세요.','확인해 주시기 바랍니다.'],['보내 주세요.','보내 주시기 바랍니다.']];
export function suggestRefinements(text, mode='concise', terms=[]){
 if(typeof text!=='string'||text.length>5000) throw new RangeError('입력은 5,000자 이하로 제한됩니다.');
 const ranges=[...protectedRanges(text,terms),...academicProtectedRanges(text),...Array.from(text.matchAll(/(?:https?:\/\/|www\.)[^\s<>"']+/giu),m=>({start:m.index,end:m.index+m[0].length}))];
 const rules=mode==='formal'?[...concise,...formal]:concise; const out=[];
 for(const [original,replacement] of rules){let start=0;while((start=text.indexOf(original,start))!==-1){const end=start+original.length; if(!/[\p{L}\p{N}]/u.test(text[start-1]||'')&&!/[\p{L}\p{N}]/u.test(text[end]||'')&&!ranges.some(r=>start<r.end&&end>r.start))out.push({start,end,original,replacement,reason:formal.some(r=>r[0]===original)?'공식 문체 제안':'중복 표현 간결화'});start=end;}}
 return out.sort((a,b)=>a.start-b.start).filter((e,i,a)=>!i||e.start>=a[i-1].end).slice(0,100);
}
export function applyRefinements(text, edits){let cursor=0,result='';for(const e of [...edits].sort((a,b)=>a.start-b.start)){if(!Number.isInteger(e.start)||!Number.isInteger(e.end)||e.start<cursor||e.end<=e.start||e.end>text.length||text.slice(e.start,e.end)!==e.original||typeof e.replacement!=='string')throw new Error('원문과 제안이 일치하지 않습니다.');result+=text.slice(cursor,e.start)+e.replacement;cursor=e.end;}return result+text.slice(cursor);}
