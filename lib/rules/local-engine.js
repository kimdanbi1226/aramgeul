(()=>{"use strict";
const data=globalThis.AramLocalRules;if(!data||!Array.isArray(data.rules))throw Error("교정 규칙을 불러오지 못했습니다.");
const wordChar=c=>/[\p{L}\p{N}\p{M}_]/u.test(c||"");
const nounRules=new Set(["역활","몇일","갯수","댓가","눈꼽","귀뜸","설레임","곱배기","뒤치닥거리","쌍동이","개구장이"]);
const reviewRules=[["놀랍게도","주관적 표현","평가의 근거를 확인해 주세요."],["안타깝게도","주관적 표현","평가의 근거를 확인해 주세요."],["개인적으로","주관적 표현","연구자의 견해와 결과를 구분해 주세요."],["당연히","단정적 표현","근거를 확인해 주세요."],["무조건","단정적 표현","적용 조건과 범위를 확인해 주세요."],["되어졌다","피동 표현","불필요한 피동인지 검토해 주세요."],["보여진다","피동 표현","문맥상 적절한지 확인해 주세요."],["인과관계가 확실하다","인과관계","연구 설계가 인과관계를 뒷받침하는지 검토해 주세요."],["모든 사람은","일반화 범위","표본과 모집단의 범위를 확인해 주세요."]];
const documentRules=[["금번","이번"],["금일","오늘"],["명일","내일"],["익일","다음 날"],["차주","다음 주"],["상기 내용","위 내용"],["하기 내용","아래 내용"],["유선상으로","전화로"],["소정의 양식","정해진 양식"]];
function checkText(text,{criterion="basic",protected_terms=[]}={}){
if(typeof text!=="string"||!text.trim()||text.length>5000||!/[가-힣]/u.test(text))throw Error("한글이 포함된 5,000자 이내 문장을 입력해 주세요.");
const ranges=[];const add=(s,e)=>ranges.push([s,e]);for(const m of text.matchAll(/https?:\/\/[^\s]+|www\.[^\s]+|[^\s@]+@[^\s@]+\.[^\s@]+|\x60[^\x60]*\x60|“[^”]*”|‘[^’]*’|"[^"\n]*"/gu))add(m.index,m.index+m[0].length);
for(const t of (Array.isArray(protected_terms)?protected_terms:[]).slice(0,50)){if(typeof t!=="string"||!t.trim()||t.length>100)continue;for(let i=text.indexOf(t);i>=0;i=text.indexOf(t,i+t.length))add(i,i+t.length)}
if(criterion==="academic"){const ref=text.match(/(?:^|\n)\s*(?:참고문헌|References)\s*(?:\n|$)/i);if(ref)add(ref.index,text.length);for(const m of text.matchAll(/\[\d+(?:[–,\-]\d+)*\]/gu))add(m.index,m.index+m[0].length)}
const protectedAt=(a,b)=>ranges.some(([s,e])=>a<e&&b>s);
function occurrences(s,fn,particles=false){for(let i=text.indexOf(s);i>=0;i=text.indexOf(s,i+s.length)){const e=i+s.length;if(wordChar(text[i-1])||protectedAt(i,e))continue;if(wordChar(text[e])){if(!particles||! /^(?:으로|에서|에게|까지|부터|처럼|보다|라도|만큼|은|는|이|가|을|를|에|의|도|만|과|와|로)(?![\p{L}\p{N}\p{M}_])/u.test(text.slice(e)))continue;}fn(i,e)}}
const candidates=[];for(const r of data.rules)occurrences(r.from,(start,end)=>candidates.push({start,end,original:text.slice(start,end),replacement:r.to,reason:r.reason,category:r.category,sourceId:r.sourceId||null}),nounRules.has(r.from));

// E03: restricted, explicit inflected stems; no arbitrary Korean token segmentation.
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

candidates.sort((a,b)=>a.start-b.start||b.end-a.end);const edits=[];let pos=0,revised="";for(const e of candidates){if(e.start<pos)continue;revised+=text.slice(pos,e.start)+e.replacement;pos=e.end;edits.push(e)}revised+=text.slice(pos);
const items=[];
function review(textValue,category,reason,start,end,alternative=""){if(protectedAt(start,end)||edits.some(e=>start<e.end&&end>e.start))return;items.push({text:textValue,category,reason,start,end,alternative})}
if(criterion==="academic"){
for(const [word,category,reason] of reviewRules)occurrences(word,(start,end)=>review(word,category,reason,start,end));
const academicMore=[
["아주 많이","정량적 표현","가능하면 측정값이나 비교 기준을 함께 제시하세요."],
["매우 큰 차이","정량적 표현","차이의 크기와 비교 기준을 구체적으로 제시하세요."],
["완벽하게 입증","단정적 표현","검증 범위와 불확실성을 명시하세요."],
["명백하게 증명","단정적 표현","연구 설계가 이 결론을 뒷받침하는지 확인하세요."],
["누구나 알다시피","근거 확인","독자의 공통 지식으로 가정하기보다 근거를 제시하세요."],
["잘 알려져 있다","근거 확인","필요한 경우 선행 연구나 출처를 제시하세요."],
["확실히 알 수 있다","단정적 표현","자료가 뒷받침하는 범위에서 결론을 기술하세요."],
["반드시 필요하다","단정적 표현","필요성에 대한 근거와 적용 조건을 검토하세요."],
["절대적으로","단정적 표현","예외와 적용 범위를 검토하세요."],
["통계적으로 유의미한","통계 표현","통계 검정의 유의성을 뜻한다면 검정 결과와 유의수준을 제시하세요."],
["유의확률이 0","통계 표현","출력값의 반올림 여부를 확인하고 정확한 보고 방식을 검토하세요."],
["가설을 채택하였다","통계 표현","검정 방법에 따라 기각 또는 기각하지 못했다는 표현이 적절한지 확인하세요."],
["상관관계로 인해","인과 해석","상관관계만으로 인과관계를 확정할 수 없습니다. 연구 설계를 확인하세요."],
["원인임을 증명","인과 해석","인과 추론을 뒷받침하는 연구 설계와 가정을 확인하세요."],
["본 연구는 최초","연구 독창성","최초라는 주장은 문헌 검색 범위와 근거가 필요합니다."],
["연구 결과가 일반화","일반화 범위","표집 방법과 모집단의 범위를 함께 검토하세요."]];
for(const [word,category,reason] of academicMore)occurrences(word,(start,end)=>review(word,category,reason,start,end));
}
if(criterion==="document"){
const more=[["작일","어제"],["금주","이번 주"],["전주","지난주"],["구두상으로","구두로"],["메일상으로","이메일로"],["기 송부","이미 보낸"],["기 제출","이미 제출한"],["기 수령","이미 받은"],["해당 건","해당 사안"],["제반 사항","관련 사항 전반"],["제반 여건","관련 조건 전반"],["소정의 절차","정해진 절차"],["유관 부서","관련 부서"],["유관 기관","관련 기관"],["자료 송부","자료 보내기"],["별도 안내","따로 안내"],["변경 사유","변경한 이유"],["미결 사항","아직 결정되지 않은 사항"],["미처리 건","아직 처리하지 않은 건"],["추후 협의","나중에 협의"],["추후 안내","나중에 안내"]];
for(const [word,alt] of [...documentRules,...more])occurrences(word,(start,end)=>review(word,"쉬운 문서 표현","문맥에 맞는 경우 ‘"+alt+"’로 쉽게 표현할 수 있습니다. 오류는 아닙니다.",start,end,alt));
const checks=[["빠른 시일 내","일정 명확성","가능하면 회신 또는 완료 기한을 구체적인 날짜로 명시하세요."],["조속한 시일 내","일정 명확성","필요한 처리 기한을 구체적으로 명시하세요."],["가능한 한 빠르게","일정 명확성","필요한 완료 시점을 구체적으로 안내하세요."],["월말까지","일정 명확성","기준 월과 날짜가 명확한지 확인하세요."],["상기와 같이","참조 명확성","앞서 언급한 내용이 무엇인지 명확한지 확인하세요."],["관련 사항","내용 명확성","중요한 경우 대상 항목이나 요청 사항을 명시하세요."],["담당자에게 문의","연락처 확인","필요하면 담당 부서나 연락 수단을 함께 안내하세요."]];
for(const [word,category,reason] of checks)occurrences(word,(start,end)=>review(word,category,reason,start,end));
}
items.sort((a,b)=>a.start-b.start||b.end-a.end);const uniqueItems=items.filter((r,i)=>!items.slice(0,i).some(p=>p.start===r.start&&p.end===r.end&&p.category===r.category));
return {revised,edits,criterion_review:{items:uniqueItems},engine:"aram-local",engine_version:data.version+"-E05",rule_count:data.rules.length,engine_warning:"아람글 자체 등록 규칙 기반 검사입니다. 형태소 분석 및 문맥 전체 검사는 포함되지 않으며 미검출 오류가 있을 수 있습니다."}}
globalThis.AramLocalChecker={checkText,ruleCount:data.rules.length,version:data.version};})();