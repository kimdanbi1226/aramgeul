(()=>{"use strict";
// T03: compose a unique grammatical prefix with an exact registered spelling correction.
function collect(ctx){const out=[];const spelling=globalThis.AramChatSpelling,boundary=globalThis.AramV2Boundary;if(!spelling||!boundary)return out;
for(const m of ctx.text.matchAll(/[가-힣]{3,40}/gu)){const original=m[0],start=m.index,end=start+original.length;if(ctx.wordChar(ctx.text[start-1])||ctx.wordChar(ctx.text[end])||ctx.protectedAt(start,end)||boundary.known(original))continue;
const hits=new Set();for(let i=1;i<original.length-1;i++){const prefix=original.slice(0,i),tail=original.slice(i),correct=spelling.lookup(tail);if(!correct)continue;const paths=boundary.prefixes(prefix);if(paths.length===1)hits.add(paths[0]+" "+correct);}
if(hits.size===1)out.push({start,end,text:original,alternative:[...hits][0],category:"복합 교정 검토",reason:"등록된 문법 구조와 일상 용언 표기 규칙을 함께 적용한 제안입니다. 문맥을 확인하세요.",confidence:"review",sourceId:"T03"});
}return out}
globalThis.AramChatCompound={collect};})();