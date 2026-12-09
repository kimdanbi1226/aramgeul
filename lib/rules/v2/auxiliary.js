(()=>{"use strict";
// V12: preserve permitted joined auxiliary forms; suggest spacing only for bounded ambiguous patterns.
const bases="검토해|확인해|작성해|수정해|전달해|설명해|보내|읽어|먹어|살펴|알아|찾아|만들어|도와|해|써|말해|기다려|정리해|준비해|사용해|공유해";
const tails="주세요|주십시오|주시기|주시길|주시면|주셨으면|주었다|주었습니다|줬다|줘요|보세요|보십시오|보았다|봤다|보겠습니다|보았다";
function collect(ctx){const edits=[],review=[];function scan(re,make,reason,mode){for(const m of ctx.text.matchAll(re)){const start=m.index,end=start+m[0].length;if(ctx.wordChar(ctx.text[start-1])||ctx.wordChar(ctx.text[end])||ctx.protectedAt(start,end))continue;const replacement=make(m);if(replacement===m[0])continue;const e={start,end,sourceId:"V12",reason};if(mode==="review")review.push({...e,text:m[0],alternative:replacement,category:"띄어쓰기 후보",confidence:"review"});else edits.push({...e,original:m[0],replacement,category:"spacing"})}}
// A particle on the preceding expression requires separation. Restrict to explicit forms.
scan(/(읽어도|먹어도|해도|써도|봐도|확인해도|검토해도)([ \t]*)(보다|보았다|봤다|보세요)/gu,m=>m[1]+" "+m[3],"조사가 붙은 앞말과 뒤 용언은 띄어 씁니다.","review");
// Explicit multiword constructions with a nominalized or connecting ending.
scan(/(하지|먹지|읽지|가지|오지|보지|쓰지|확인하지|검토하지|작성하지|수정하지|사용하지)([ \t]*)(않습니다|않아요|않았다|않는다|않다|않고|않으면|못하다|못했다|못합니다|못했어요|말다|마세요|말아 주세요)/gu,m=>m[1]+" "+m[3],"‘-지’ 뒤의 보조 용언 ‘않다’, ‘못하다’, ‘말다’는 띄어 씁니다.");
// Do not flag ordinary one-word spellings or permitted joined forms. Long compounds are review only.
scan(new RegExp("(검토해|확인해|작성해|수정해|전달해|설명해|정리해|준비해|사용해|공유해)("+tails+")","gu"),m=>m[1]+" "+m[2],"보조 용언은 띄어 쓰는 것이 원칙입니다. 합성·파생 용언의 길이와 문맥에 따라 허용 여부가 달라질 수 있어 확인이 필요합니다.","review");
// Only the unambiguously broken ending in the registered request forms.
scan(new RegExp("("+bases+")([ \\t]+)(주세)([ \\t]+)(요)","gu"),m=>m[1]+" 주세요","‘주세요’ 내부의 어미는 띄어 쓰지 않습니다.");
return {edits,review}}
globalThis.AramV2Auxiliary={collect};})();