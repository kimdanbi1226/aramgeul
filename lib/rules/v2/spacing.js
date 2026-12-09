(()=>{"use strict";function collect(ctx){const {text,wordChar,protectedAt}=ctx;const candidates=[];// E03: restricted, explicit inflected stems; no arbitrary Korean token segmentation.
const stems="할|갈|올|볼|쓸|읽을|먹을|들을|만들|찾을|배울|설명할|확인할|선택할|비교할|수정할|이용할|참여할|기다릴|이해할|분석할|해결할|준비할|제출할|기록할|사용할|작성할|검토할|진행할|변경할|완료할|공유할|전달할|신청할|구매할|받을|보낼|알|살|낼|열|닫을|찍을|그릴|수영할|운전할|요리할";
const positive="있습니다|있습니까|있어요|있었다|있었어요|있었습니다|있겠어요|있겠다|있을까요|있을까|있으면|있어서|있지만|있으니|있어도|있고|있는|있다|있어|있을";
const negative="없습니다|없습니까|없어요|없었다|없었어요|없었습니다|없겠어요|없겠다|없을까요|없을까|없으면|없어서|없지만|없으니|없어도|없고|없는|없다|없어|없을";
const uncertain="같습니다|같아요|같았다|같았어요|같겠어요|같으면|같아서|같지만|같고|같다|같아|같은";
const future=stems+"|좋을|나쁠|쉬울|어려울|빠를|느릴|맞을|틀릴|필요할|가능할|충분할|부족할|비슷할|다를|편할|불편할|늦을|도착할|성공할|실패할|변경될|완료될|늘어날|줄어들|이어질";
const nominal="것|뿐|만큼|때|줄|리";
function pattern(re,make,reason){for(const m of text.matchAll(re)){const start=m.index,end=start+m[0].length;if(wordChar(text[start-1])||wordChar(text[end])||protectedAt(start,end))continue;const replacement=make(m);if(replacement===m[0])continue;candidates.push({start,end,original:m[0],replacement,reason,category:"spacing",sourceId:"E03-pattern"})}}
pattern(new RegExp("("+stems+")([ \\t]*)수([ \\t]*)("+positive+"|"+negative+")","gu"),m=>m[1]+" 수 "+m[4],"가능성의 의존 명사 ‘수’는 앞말과 띄어 쓰고 뒤 용언도 띄어 씁니다.");
pattern(new RegExp("("+future+")([ \\t]*)것([ \\t]*)("+uncertain+")","gu"),m=>m[1]+" 것 "+m[4],"추측을 나타내는 ‘것 같다’는 각 단어를 띄어 씁니다.");
pattern(new RegExp("("+stems+")([ \\t]*)뿐(이다|입니다|이었다|이지만|이고|이라는|이므로)","gu"),m=>m[1]+" 뿐"+m[3],"관형어 뒤 의존 명사 ‘뿐’은 띄어 씁니다.");
pattern(new RegExp("("+stems+")([ \\t]*)줄([ \\t]*)(안다|압니다|알아요|알았다|알고|모른다|모릅니다|몰라요|몰랐다|모르고)","gu"),m=>m[1]+" 줄 "+m[4],"능력이나 방법을 나타내는 의존 명사 ‘줄’은 띄어 씁니다.");
pattern(new RegExp("("+stems+")([ \\t]*)리([ \\t]*)(없다|없습니다|없어요|없었다|없겠지|없을|없는|없고)","gu"),m=>m[1]+" 리 "+m[4],"가능성을 나타내는 의존 명사 ‘리’는 띄어 씁니다.");
// Keep bare ambiguous forms (e.g. 할때 as a name, 할만큼, auxiliary verb variants) out of automatic patterns.


return candidates;}globalThis.AramV2Spacing={collect};})();