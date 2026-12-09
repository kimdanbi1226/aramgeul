(()=>{"use strict";
// V11: bounded contextual patterns. Ambiguous bare forms remain suggestions.
const stems="할|갈|올|볼|쓸|읽을|먹을|들을|만들|찾을|배울|설명할|확인할|선택할|비교할|수정할|이용할|참여할|기다릴|이해할|분석할|해결할|준비할|제출할|기록할|사용할|작성할|검토할|진행할|변경할|완료할|공유할|전달할|신청할|구매할|받을|보낼|알|살|낼|열|닫을|찍을|그릴|공부할|일할|그럴|이럴|저럴|될|좋을|어려울|끝날|도착할";
const past="한|간|온|본|쓴|읽은|먹은|들은|만든|찾은|배운|확인한|작성한|검토한|시작한|끝낸|만난|떠난|입사한|졸업한|공부한|일한|사용한|구매한|받은|보낸|지낸";
const present="하는|가는|오는|보는|쓰는|읽는|먹는|듣는|만드는|찾는|배우는|확인하는|작성하는|검토하는|정리하는|준비하는|사용하는|공부하는|일하는|연구하는|분석하는|제작하는|개발하는|운영하는|설명하는";
const heads="업무|회의|검토|작업|수업|운전|통화|상담|검사|연구|분석|제작|개발|배송|처리|진행|준비|촬영|공사|공부|휴식|이동|식사|여행";
function collect(ctx){const edits=[],review=[];function scan(re,make,reason,mode){for(const m of ctx.text.matchAll(re)){const start=m.index,end=start+m[0].length;if(ctx.wordChar(ctx.text[start-1])||ctx.wordChar(ctx.text[end])||ctx.protectedAt(start,end))continue;const replacement=make(m);if(replacement===m[0])continue;if(mode==="review")review.push({text:m[0],start,end,alternative:replacement,category:"띄어쓰기 후보",reason,confidence:"review",sourceId:"V11"});else edits.push({original:m[0],start,end,replacement,category:"spacing",reason,sourceId:"V11"})}}
const gap="[ \\t]*";
scan(new RegExp("("+stems+")("+gap+")리("+gap+")(없습니다|없어요|없었다|없겠지|없겠다|없다|없어|없는|없고)","gu"),m=>m[1]+" 리 "+m[4],"의존 명사 ‘리’는 앞말과 띄어 쓰고 뒤 용언도 띄어 씁니다.");
scan(new RegExp("("+past+")("+gap+")지("+gap+")(오래됐습니다|오래되었다|오래됐다|오래되었습니다|오래됐어요|오래되다|오래됐다|얼마나 됐나요|얼마나 됐다|며칠 됐다|얼마 안 됐다)","gu"),m=>m[1]+" 지 "+m[4],"시간의 경과를 나타내는 의존 명사 ‘지’는 띄어 씁니다.");
scan(new RegExp("("+past+")("+gap+")지("+gap+")([0-9]+[ \\t]*(?:년|개월|달|주|일|시간|분))","gu"),m=>m[1]+" 지 "+m[4],"시간의 경과를 나타내는 의존 명사 ‘지’는 띄어 씁니다.");
scan(new RegExp("("+present+")("+gap+")데("+gap+")(시간이|비용이|노력이|도움이|어려움이|문제가)","gu"),m=>m[1]+" 데 "+m[4],"일이나 경우를 뜻하는 의존 명사 ‘데’일 수 있습니다. 연결 어미 ‘-는데’와 문맥을 구분하세요.","review");
scan(new RegExp("("+heads+")("+gap+")중(입니다|이었다|이었습니다|이다|이에요|이므로|이어서|에는|에도)","gu"),m=>m[1]+" 중"+m[3],"일이 진행되는 동안을 뜻하는 ‘중’은 앞말과 띄어 씁니다.");
scan(new RegExp("("+stems+")("+gap+")때(에는|에도|까지|마다|부터|는|에|가|를|도)?","gu"),m=>m[1]+" 때"+(m[3]||""),"시간이나 경우를 나타내는 명사 ‘때’는 관형어와 띄어 씁니다. 문맥을 확인하세요.","review");
scan(new RegExp("("+stems+")("+gap+")만큼(은|도|만|이나)?","gu"),m=>m[1]+" 만큼"+(m[3]||""),"관형어 뒤 의존 명사 ‘만큼’은 띄어 씁니다. 체언 뒤 조사와 구분하세요.","review");
return {edits,review}}
globalThis.AramV2Dependent={collect};
})();