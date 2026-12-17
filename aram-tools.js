(()=>{"use strict";
const $=id=>document.getElementById(id),source=$("text"),count=$("count"),check=$("check"),result=$("result"),status=$("status"),out=$("resultContent"),edited=$("editResultText");
if(!source||!check||!result||!status||!out||!edited)return;
const edit=$("editResult"),copy=$("copyResult"),recheck=$("recheck"),opts=[...document.querySelectorAll(".criterion-option")],note=$("criterionNote");
const protection=document.querySelector('input[placeholder="브랜드명, 인명, 전문용어"]');
const notes={basic:"맞춤법·띄어쓰기·표현을 기본 기준으로 검사합니다.",document:"맞춤법과 함께 읽기 쉬운 업무 문서 표현을 제안합니다.",academic:"맞춤법과 함께 등록된 학술 표현을 검토하고 참고문헌을 보호합니다."};
let mode=opts.find(b=>b.classList.contains("active"))?.dataset.criterion||"basic",serial=0,running=false,valid=false,toastTimer;
const node=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n};
const showStatus=(text,type="idle")=>{status.textContent=text;status.dataset.state=type};
const toast=text=>{const n=$("siteToast");if(!n){return}n.textContent=text;n.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>{n.textContent="";n.classList.remove("show")},3000)};
const setBusy=busy=>{result.setAttribute("aria-busy",String(busy));check.disabled=busy;if(recheck)recheck.disabled=busy;check.classList.toggle("is-checking",busy);const label=check.querySelector(".check-label");if(label)label.textContent=busy?"검사 중…":"검사하기";else if(busy){check.dataset.old=check.textContent;check.textContent="검사 중…"}else if(check.dataset.old){check.textContent=check.dataset.old;delete check.dataset.old}};
function notice(text,kind="notice"){out.replaceChildren(node("div","checker-message "+kind,text));result.classList.add("show")}
function reset(clear=false){stopWorker();clearPreview();result.dataset.ready="false";result.dataset.stage="idle";delete result.dataset.preliminaryMs;++serial;running=false;setBusy(false);valid=false;edited.value="";edited.readOnly=true;result.classList.remove("editing");if(edit){edit.disabled=true;edit.textContent="편집하기"}if(copy)copy.disabled=true;if(clear)source.value="";count.textContent=source.value.length.toLocaleString("ko-KR");showStatus("검사 전");notice("문장을 입력한 후 검사하기를 눌러 주세요.");if(recheck)recheck.disabled=true}
const rules=[["되요","돼요","되어요의 준말은 돼요입니다."],["몇일","며칠","날짜나 기간을 나타내는 표준어는 며칠입니다."],["역활","역할","맡은 임무를 뜻하는 표준 표기는 역할입니다."],["어떻해","어떡해","어떻게 해의 준말은 어떡해입니다."],["할수있다","할 수 있다","의존 명사 수는 앞말과 띄어 씁니다."],["할수있습니다","할 수 있습니다","의존 명사 수는 앞말과 띄어 씁니다."],["할수없다","할 수 없다","의존 명사 수는 앞말과 띄어 씁니다."],["할수없습니다","할 수 없습니다","의존 명사 수는 앞말과 띄어 씁니다."]];
function limited(text,terms,criterion){const protectedRanges=[];for(const m of text.matchAll(/https?:\/\/[^\s]+|www\.[^\s]+|[^\s@]+@[^\s@]+\.[^\s@]+|`[^`]*`/gu))protectedRanges.push([m.index,m.index+m[0].length]);for(const t of terms){if(!t)continue;for(let i=text.indexOf(t);i>=0;i=text.indexOf(t,i+t.length))protectedRanges.push([i,i+t.length])}if(criterion==="academic"){for(const m of text.matchAll(/“[^”]*”|"[^"]*"|\[\d+(?:[–,\-]\d+)*\]/gu))protectedRanges.push([m.index,m.index+m[0].length]);const refs=text.match(/(?:^|\n)\s*(?:참고문헌|References)\s*(?:\n|$)/i);if(refs)protectedRanges.push([refs.index,text.length])}const changes=[];for(const [a,b,reason] of rules){for(let i=text.indexOf(a);i>=0;i=text.indexOf(a,i+a.length)){const j=i+a.length;if(/[\p{L}\p{N}_]/u.test(text[i-1]||"")||/[\p{L}\p{N}_]/u.test(text[j]||""))continue;if(protectedRanges.some(([s,e])=>i<e&&j>s))continue;changes.push({start:i,end:j,replacement:b,original:a,reason})}}changes.sort((a,b)=>a.start-b.start);let pos=0,revised="",edits=[];for(const e of changes){if(e.start<pos)continue;revised+=text.slice(pos,e.start)+e.replacement;pos=e.end;edits.push(e)}const review=[];if(criterion==="academic"){const academic=[["놀랍게도","주관적 표현","연구자의 평가와 관찰 결과를 구분해 주세요."],["안타깝게도","주관적 표현","평가의 근거를 확인해 주세요."],["개인적으로","주관적 표현","연구자의 개인적 견해인지 명확히 해 주세요."],["당연히","단정적 표현","주장을 뒷받침하는 근거를 확인해 주세요."],["무조건","단정적 표현","적용 조건과 범위를 확인해 주세요."],["되어졌다","피동 표현","불필요한 피동 표현인지 검토해 주세요."],["보여진다","피동 표현","문맥상 적절한 서술인지 확인해 주세요."],["인과관계가 확실하다","인과관계","연구 설계가 인과관계 주장을 뒷받침하는지 확인해 주세요."],["모든 사람은","일반화 범위","표본과 모집단의 범위를 확인해 주세요."]];for(const [word,category,reason] of academic){for(let i=text.indexOf(word);i>=0;i=text.indexOf(word,i+word.length)){if(!protectedRanges.some(([s,e])=>i<e&&i+word.length>s))review.push({text:word,category,reason})}}}return {revised:revised+text.slice(pos),edits,criterion_review:{items:review}}}
let preview=null,renderedText="",selectionSession=null;
function clearPreview(){selectionSession=null;if(preview){preview.remove();preview=null}renderedText="";edited.hidden=false;}
function render(data,text,local,reason){
clearPreview();result.dataset.ready="true";result.dataset.stage="final";out.replaceChildren();
const raw=Array.isArray(data.edits)?data.edits:Array.isArray(data.rule_edits)?data.rule_edits:[];
const edits=[];let end=0;for(const e of raw.slice().sort((a,b)=>a.start-b.start||b.end-a.end)){if(!Number.isInteger(e.start)||!Number.isInteger(e.end)||e.start<end||e.end<=e.start||e.end>text.length||typeof e.replacement!=="string")continue;edits.push(e);end=e.end;}
const rawReviews=Array.isArray(data.criterion_review?.items)?data.criterion_review.items:[];
// Suppress a whitespace-only suggestion inside a specific contextual correction
// when it would split the very expression that the contextual rule replaces.
const contextual=rawReviews.filter(r=>r.sourceId==="V15"&&typeof r.alternative==="string"&&r.alternative&&Number.isInteger(r.start)&&Number.isInteger(r.end));
const reviews=rawReviews.filter(r=>{
 if(typeof r.alternative!=="string"||!Number.isInteger(r.start)||!Number.isInteger(r.end))return true;
 const original=text.slice(r.start,r.end);
 if(original.replace(/\s/g,"")!==r.alternative.replace(/\s/g,"")||original===r.alternative)return true;
 return !contextual.some(c=>c.start<=r.start&&r.end<=c.end&&c.alternative.replace(/\s/g,"")!==text.slice(c.start,c.end).replace(/\s/g,""));
});
edited.value=data.revised;edited.scrollTop=0;edited.scrollLeft=0;edited.readOnly=true;renderedText=edited.value;valid=true;result.classList.add("show");if(edit)edit.disabled=false;if(copy)copy.disabled=false;if(recheck)recheck.disabled=false;
const restricted=local||data.inspection_limited===true||/로딩 실패|로딩하지 못|생략했습니다|제한 검사|일부 검사|자료 일부/.test(data.engine_warning||"");
showStatus(restricted?"제한 검사 완료":edits.length?"교정 제안 확인":reviews.length?"검토 제안 확인":"검사 완료",restricted?"warning":edits.length||reviews.length?"success":"idle");
const summary=node("div","checker-overview");summary.append(node("strong","checker-overview-main","교정 제안 "+edits.length+"건"),node("span","checker-overview-review","표현 검토 "+reviews.length+"건"));out.append(summary);
const warning=local?"기본 규칙 8개로 제한 검사했습니다. 전체 맞춤법·문법 검사가 아닙니다.":data.engine_warning||"";
const outcome=node("div","checker-outcome"+(restricted?" is-limited":""));outcome.setAttribute("role","status");
const headline=restricted?"제한된 검사 결과입니다.":edits.length?"수정할 표현을 확인해 주세요.":reviews.length?"확인할 표현이 있습니다.":"현재 검사 범위에서 발견된 오류가 없습니다.";
const description=restricted?"일부 검사 기능이 작동하지 않았거나 자료를 불러오지 못했습니다. 검사 결과가 없더라도 오류가 없다는 뜻은 아닙니다.":edits.length?"자동 교정된 표현을 확인하고 필요한 항목만 적용할 수 있습니다.":reviews.length?"자동 교정 항목은 없지만 문맥이나 표기를 확인할 표현이 있습니다.":"등록된 규칙과 분석 범위 안에서 오류를 찾지 못했습니다. 모든 맞춤법과 띄어쓰기가 정확하다는 의미는 아닙니다.";
outcome.append(node("strong","checker-outcome-title",headline),node("p","checker-outcome-copy",description));out.append(outcome);
if(warning){const scope=node("details","checker-scope-details");scope.append(node("summary","","검사 범위 및 제한 안내"),node("p","checker-scope",warning+(local&&reason?" ("+reason+")":"")));out.append(scope);}
const categories={orthography:"맞춤법",spacing:"띄어쓰기",context:"문맥 표현"};
const list=node("div","checker-findings");const detailNodes=[];
const labels=node("div","checker-preview-legend");labels.append(node("span","checker-legend-correction","교정된 표현"),node("span","checker-legend-review","검토 권장 표현"));if(edits.length||reviews.length)out.append(labels);
const choices=[...edits.map((e,i)=>({...e,key:"e"+i,index:i,kind:"correction",state:"applied",text:text.slice(e.start,e.end)})),...reviews.map((r,i)=>({...r,key:"r"+i,index:edits.length+i,kind:"review",state:"pending",replacement:r.alternative}))];
const eligible=c=>Number.isInteger(c.start)&&Number.isInteger(c.end)&&c.start>=0&&c.end>c.start&&c.end<=text.length&&c.text===text.slice(c.start,c.end)&&typeof c.replacement==="string"&&c.replacement.length>0&&c.replacement!==c.text&&!/\s\/\s/.test(c.replacement);
if(globalThis.ARAM_BENCHMARK_CAPTURE===true)globalThis.ARAM_BENCHMARK_RESULT={input:text,revised:data.revised,limited:restricted,automatic:choices.filter(c=>c.kind==="correction"&&eligible(c)).map(({start,end,replacement})=>({start,end,replacement})),suggested:choices.filter(c=>eligible(c)).map(({start,end,replacement})=>({start,end,replacement})),unscoredReviews:choices.filter(c=>c.kind==="review"&&!eligible(c)).length,unscoredReviewDetails:choices.filter(c=>c.kind==="review"&&!eligible(c)).map(({start,end,text,category,sourceId,replacement})=>({start,end,text,category,sourceId,replacement}))};
const overlaps=(a,b)=>a.start<b.end&&b.start<a.end;
const chunks=[];let pos=0;for(const e of edits){chunks.push(text.slice(pos,e.start),e.replacement);pos=e.end}chunks.push(text.slice(pos));
const canPreview=chunks.join("")===data.revised;
if(canPreview){
preview=node("div","checker-highlight-preview");preview.setAttribute("role","region");preview.setAttribute("aria-label","수정된 문장 미리보기");preview.tabIndex=0;edited.before(preview);edited.hidden=true;
}
const controls=new Map();
function refreshSelection(){
if(!canPreview)return;
const applied=choices.filter(c=>c.state==="applied"&&eligible(c)).sort((a,b)=>a.start-b.start);
let cursor=0,output="";for(const c of applied){if(c.start<cursor)continue;output+=text.slice(cursor,c.start)+c.replacement;cursor=c.end}output+=text.slice(cursor);
edited.value=output;renderedText=output;
summary.firstElementChild.textContent="적용된 교정 "+applied.length+"건";summary.lastElementChild.textContent="남은 검토 "+choices.filter(c=>c.state==="pending").length+"건";
for(const c of choices){const ui=controls.get(c.key);if(!ui)continue;ui.box.dataset.choiceState=c.state;ui.state.textContent=c.state==="applied"?"적용됨":c.state==="excluded"?"제외됨":"검토 대기";if(ui.apply){ui.apply.textContent=c.state==="applied"?"되돌리기":"적용";ui.apply.disabled=!edited.readOnly;}ui.exclude.textContent=c.state==="excluded"?"다시 검토":"제외";ui.exclude.disabled=!edited.readOnly;}
if(!preview)return;preview.replaceChildren();
const marks=[...applied];for(const c of choices){if(c.state!=="pending"||!Number.isInteger(c.start)||!Number.isInteger(c.end)||c.start<0||c.end<=c.start||c.end>text.length||c.text!==text.slice(c.start,c.end)||marks.some(x=>overlaps(x,c)))continue;marks.push(c)}
marks.sort((a,b)=>a.start-b.start);cursor=0;for(const c of marks){preview.append(document.createTextNode(text.slice(cursor,c.start)));const b=node("button","checker-inline-mark "+(c.state==="applied"?"correction":"review"),c.state==="applied"?c.replacement:c.text);b.type="button";b.setAttribute("aria-label",(c.state==="applied"?"적용된 교정: ":"검토: ")+c.text);b.addEventListener("click",()=>{const target=detailNodes[c.index];target?.scrollIntoView({block:"nearest",behavior:"auto"});target?.focus({preventScroll:true})});preview.append(b);cursor=c.end}preview.append(document.createTextNode(text.slice(cursor)));
}
function changeChoice(c,action){
if(!canPreview||!valid||!edited.readOnly||source.value!==text)return;
if(action==="apply"){if(c.state==="applied"){c.state="pending";}else{if(!eligible(c))return;const conflicts=choices.filter(x=>x!==c&&x.state==="applied"&&overlaps(x,c));for(const x of conflicts)x.state="pending";c.state="applied";if(conflicts.length)toast("겹치는 기존 교정 "+conflicts.length+"건을 되돌렸습니다.");}}
else c.state=c.state==="excluded"?"pending":"excluded";
refreshSelection();
}
function addChoiceControls(box,c){
if(!canPreview)return;const bar=node("div","checker-choice-actions");const state=node("span","checker-choice-state");state.setAttribute("aria-live","polite");bar.append(state);let apply=null;
if(eligible(c)){apply=node("button","checker-choice-apply");apply.type="button";apply.addEventListener("click",()=>changeChoice(c,"apply"));bar.append(apply);}
const exclude=node("button","checker-choice-exclude");exclude.type="button";exclude.addEventListener("click",()=>changeChoice(c,"exclude"));bar.append(exclude);box.append(bar);controls.set(c.key,{box,state,apply,exclude});
}
selectionSession={refresh:refreshSelection};

for(const [i,e] of edits.entries()){const box=node("article","checker-correction");box.tabIndex=-1;box.append(node("span","checker-finding-type correction",(categories[e.category]||"교정")+(e.confidence_tier==="rule"?" · 등록 규칙":"")),node("strong","checker-change",text.slice(e.start,e.end)+" → "+e.replacement),node("p","",e.reason||e.rule?.description||"등록 규칙에 따른 교정 제안입니다."));if(e.sourceId)box.append(node("small","checker-source-id","규칙 참조: "+e.sourceId));addChoiceControls(box,choices[i]);detailNodes.push(box);list.append(box)}
if(reviews.length)list.append(node("h3","checker-summary","문체 및 표현 검토"));
for(const [i,r] of reviews.entries()){const box=node("article","checker-correction checker-review");box.tabIndex=-1;box.append(node("span","checker-finding-type review",String(r.category||"표현 검토")+(r.confidence_tier==="style"?" · 문체 제안":r.confidence_tier==="contextual"?" · 문맥 확인":"")),node("strong","checker-change",String(r.text||"")),node("p","",String(r.reason||"문맥을 검토해 주세요.")));if(r.alternative)box.append(node("p","checker-alternative","권장 표현: "+r.alternative));addChoiceControls(box,choices[edits.length+i]);detailNodes.push(box);list.append(box)}
out.append(list);refreshSelection();
}
let activeWorker=null,cancelWorker=null;
function stopWorker(){if(cancelWorker)cancelWorker();else if(activeWorker){activeWorker.terminate();activeWorker=null}}
function checkInWorker(text,criterion,terms,token){return new Promise((resolve,reject)=>{let w;try{w=new Worker(new URL("./lib/rules/checker-worker.js?v=19",document.baseURI))}catch(e){reject(e);return}activeWorker=w;let settled=false;const done=(error,data)=>{if(settled)return;settled=true;clearTimeout(timer);w.terminate();if(activeWorker===w){activeWorker=null;cancelWorker=null}error?reject(error):resolve(data)};const timer=setTimeout(()=>done(Error("검사 시간 초과")),5000);cancelWorker=()=>done(Error("검사 취소"));w.onmessage=e=>{if(e.data?.token!==token)return;if(e.data.error)done(Error(e.data.error));else done(null,e.data.result)};w.onerror=()=>done(Error("백그라운드 검사기 실행 실패"));w.postMessage({text,criterion,protected_terms:terms,token})})}
let reusableKiwiWorker, kiwiBusy=false;
// Start model loading while the user is composing, without blocking page rendering.
function warmKiwi(){if(globalThis.ARAM_KIWI_ENABLED!==true||reusableKiwiWorker)return;try{reusableKiwiWorker=new Worker(new URL("./lib/rules/kiwi-browser-worker.mjs",document.baseURI),{type:"module"});const worker=reusableKiwiWorker;worker.onerror=()=>{if(reusableKiwiWorker===worker){worker.terminate();reusableKiwiWorker=undefined;}};worker.postMessage({warm:true});}catch(e){reusableKiwiWorker=undefined;}}
source.addEventListener('focus',warmKiwi,{once:true});
if(globalThis.ARAM_KIWI_ENABLED===true)warmKiwi();
// Conservative grammatical boundaries: require agreement with Kiwi and every changed gap to be a registered construction.
function verifiedSpacing(text,spaced){
 if(!/^[가-힣 ]+[.!?]?$/u.test(text)||text===spaced||text.replace(/ /g,'')!==spaced.replace(/ /g,''))return [];
 const words=spaced.match(/[가-힣]+/gu)||[];let offset=0;const positions=Array.from(text.matchAll(/[^ ]/gu),m=>m.index);const edits=[];
 const subject=/^(?:오늘은|내일은|어제는|날씨가|기분이|친구가|아이가|학생이|저는|나는|우리는|밥을|책을|물을|집에서|학교에서)$/u;
 const predicate=/^(?:좋아요|좋습니다|좋아|나빠요|맑아요|흐려요|먹어요|먹을|읽을|마실|쉬겠습니다|쉬어요|가요|갑니다|산책하러|공부하러|운동하러|날씨가|기분이|집에서|학교에서)$/u;
 for(let i=0;i<words.length-1;i++){offset+=words[i].length;const a=positions[offset-1],b=positions[offset];if(b!==a+1)continue;const left=words[i],right=words[i+1];const morph=globalThis.AramV2Inflection;
 const dependent=(right==='수'&&morph?.analyze(left).some(x=>/^(?:ㄹ|을)$/.test(x.ending)))||(right==='만큼'&&/^(?:아는|먹는|읽는|노력한|공부한|일한)$/.test(left))||(right==='대로'&&/^(?:말한|정한|계획한|배운|들은)$/.test(left));
 const afterDependent=/^(?:만큼|대로)$/.test(left)&&!!morph?.has(right);
 const temporal=/^(?:오늘|내일|어제|모레|지금|아까)$/.test(left)&&/^(?:회의에|회의가|날씨가|학교에|집에|친구를|출근합니다|퇴근합니다)$/.test(right);
 const argument=/^(?:회의에|학교에|집에|친구를|자료를|문서를|파일을|메일을|신청서를|견적서를|보고서를|계약서를|책을|물을|밥을)$/.test(left)&&!!morph?.has(right);
 const adverb=/^(?:너무|정말|매우|아주|다시|함께)$/.test(left)&&!!morph?.has(right);
 const businessSubject=/^(?:일정이|계약이|주문이|배송이)$/.test(left)&&/^(?:변경됐습니다|완료됐습니다|취소됐습니다|확정됐습니다)$/.test(right);
 const stateAdverb=/^(?:날씨가|기분이|아이가|친구가|저는|나는|우리는)$/.test(left)&&/^(?:너무|정말|매우|아주|다시|함께)$/.test(right);
 if(!(businessSubject||dependent||afterDependent||temporal||argument||adverb||stateAdverb||subject.test(left)&&predicate.test(right)||/^(?:산책하러|공부하러|운동하러)$/.test(left)&&/^(?:가요|갑니다|가다|와요)$/.test(right)||/^(?:먹을|읽을|마실|할|갈|볼)$/.test(left)&&right==='수'||left==='수'&&/^(?:있어|있어요|있습니다|없어|없어요|없습니다)$/.test(right)))return [];edits.push({start:a,end:b+1,replacement:text[a]+' '+text[b],category:'spacing',confidence_tier:'rule',reason:'독립된 단어와 의존 명사는 띄어 씁니다.'});}
 if(!edits.length)return [];for(let i=1;i<edits.length;){const a=edits[i-1],b=edits[i];if(a.end>b.start){a.replacement+=b.replacement.slice(1);a.end=b.end;edits.splice(i,1);}else i++;}let revised=text;for(const e of [...edits].reverse())revised=revised.slice(0,e.start)+e.replacement+revised.slice(e.end);return revised===spaced?edits:[];
}
async function kiwiReview(data,text,terms,criterion,token){
 // Keep the existing rules authoritative; offer independent spacing candidates only.
 if(criterion==="academic"||terms.length||/[^가-힣A-Za-z0-9 \t\r\n.,!?()\[\]“”‘’「」·:;"']/u.test(text)||text.length>2000){data.inspection_limited=true;data.engine_warning=(data.engine_warning||"")+" 현재 입력 조건에서는 Kiwi 분석을 생략했습니다.";return data;}
 let w, shared=false;
 try{
  const kiwiResult=await new Promise((resolve,reject)=>{
   shared=!kiwiBusy;
   if(shared)kiwiBusy=true;
   w=shared?(reusableKiwiWorker ||= new Worker(new URL("./lib/rules/kiwi-browser-worker.mjs",document.baseURI),{type:"module"})):new Worker(new URL("./lib/rules/kiwi-browser-worker.mjs",document.baseURI),{type:"module"});
   const timer=setTimeout(()=>reject(Error("Kiwi timeout")),45000);
   w.onmessage=e=>{if(e.data.id!==1)return;clearTimeout(timer);e.data.error?reject(Error(e.data.error)):resolve(e.data)};
   w.onerror=()=>{clearTimeout(timer);reject(Error("Kiwi worker unavailable"))};
   w.postMessage({id:1,text});
  });
  const {spaced,typos=[],correctedSpaced,recovered}=kiwiResult;
 if(token!==serial)return data;
 if(recovered&&!data.edits.length&&!data.criterion_review?.items?.length){
  const {out,start,replacement}=recovered;
  const corrected=text.slice(0,start)+replacement+text.slice(start+1);
  if(Number.isInteger(start)&&start>=0&&start<text.length&&/^[가-힣]$/u.test(replacement)&&out.replace(/ /g,'')===corrected.replace(/ /g,'')){
   const second=await checkInWorker(out,criterion,terms,token);
   if(token!==serial)return data;
   if(!second.inspection_limited&&second.revised===out&&!second.criterion_review?.items?.length){
    let a=0,b=text.length,c=out.length;
    while(a<b&&a<c&&text[a]===out[a])a++;
    while(b>a&&c>a&&text[b-1]===out[c-1]){b--;c--;}
    data.edits=[{start:a,end:b,replacement:out.slice(a,c),category:"orthography",confidence_tier:"rule",reason:"자모 후보와 용언 형태소 분석을 비교하여 맞춤법과 띄어쓰기를 교정했습니다."}];
    data.revised=out;return data;
   }
  }
 }
 // Auto-apply compound corrections only when a contextual spelling rule and
 // independently verified spacing boundaries both agree, with no competing findings.
 if(!data.edits.length&&!data.criterion_review?.items?.length&&typeof spaced==="string"&&/(?:조아요|겟습니다|햇어요|햇습니다|됫습니다|됬습니다)[.!?]?$/u.test(text)){
  const base=typeof correctedSpaced==="string"?correctedSpaced:spaced;
  const second=await checkInWorker(base,criterion,terms,token).catch(()=>null);
  if(token!==serial)return data;
  if(!second||second.inspection_limited)return data;
  const target=second.revised;
  const compact=target.replace(/ /g,""),original=text.replace(/ /g,"");
  const differences=[];
  if(compact.length===original.length&&/^[가-힣 ]+[.!?]?$/u.test(text)&&!second?.criterion_review?.items?.length){
   for(let k=0;k<compact.length;k++)if(compact[k]!==original[k])differences.push(k);
   const positions=Array.from(text.matchAll(/[^ ]/gu),m=>m.index);
   if(differences.length===1){
    const k=differences[0],at=positions[k];
    const safe=(original[k]==="햇"&&compact[k]==="했"&&/(?:수정|검토|확인|작성|진행|전달)햇(?:어요|습니다)[.!?]?$/u.test(original))||(/^[됫됬]$/u.test(original[k])&&compact[k]==="됐"&&/(?:변경|완료|취소|확정)됫?습니다[.!?]?$/u.test(original.replace(/됬/g,"됫")))||(original[k]==="조"&&compact[k]==="좋"&&/(?:날씨가|기분이|정말|너무)조아요[.!?]?$/u.test(original))||(original[k]==="겟"&&compact[k]==="겠"&&/(?:쉬|하|가|먹|읽)겟습니다[.!?]?$/u.test(original));
    if(safe){
     const corrected=text.slice(0,at)+compact[k]+text.slice(at+1);
     const gaps=verifiedSpacing(corrected,target);
     if(gaps.length){
      const edits=gaps.map(e=>({...e}));
      const overlap=edits.find(e=>e.start<=at&&at<e.end);
      if(overlap){overlap.category="orthography";overlap.reason="문맥상 명백한 맞춤법 오류와 띄어쓰기를 함께 교정합니다.";}
      else edits.push({start:at,end:at+1,replacement:compact[k],category:"orthography",confidence_tier:"rule",reason:"문맥에 따른 명백한 맞춤법 오류입니다."});
      edits.sort((a,b)=>a.start-b.start);
      let result=text;for(const e of [...edits].reverse())result=result.slice(0,e.start)+e.replacement+result.slice(e.end);
      if(result===target){data.edits=edits;data.revised=result;return data;}
     }
    }
   }
  }
 }
 if(!typos.length&&!data.edits.length&&!data.criterion_review?.items?.length){const verified=verifiedSpacing(text,spaced);if(verified.length){data.edits=verified;data.revised=spaced;return data;}}
 data.criterion_review ||= {items:[]};data.criterion_review.items ||= [];
 // Promote only independent, unambiguous whitespace insertions corroborated by Kiwi.
 if(!typos.length&&!data.edits.length&&data.criterion_review.items.length&&typeof spaced==="string"){
  const verified=verifiedSpacing(text,spaced);
  const reviews=data.criterion_review.items;
  if(verified.length&&reviews.every(r=>Number.isInteger(r.start)&&Number.isInteger(r.end)&&typeof r.alternative==="string"&&r.alternative.replace(/ /g,"")===text.slice(r.start,r.end).replace(/ /g,"")&&verified.some(e=>e.start<r.end&&r.start<e.end))){
   data.edits=verified;data.revised=spaced;data.criterion_review.items=[];return data;
  }
 }
 // A whole-token spelling correction can conceal missing word boundaries.
 // Reanalyse the corrected text; downgrade the combined edit to a review rather than auto-apply guessed spacing.
 if(data.edits.length===1&&!data.criterion_review.items.length&&data.revised!==text){
   const e=data.edits[0];
   if(e.start===0&&e.end>=text.trimEnd().replace(/[.!?]+$/u,"").length){
    const again=await new Promise((resolve,reject)=>{
     const timer=setTimeout(()=>reject(Error("Kiwi reanalysis timeout")),45000);
     w.onmessage=ev=>{clearTimeout(timer);ev.data.error?reject(Error(ev.data.error)):resolve(ev.data)};
     w.onerror=()=>{clearTimeout(timer);reject(Error("Kiwi reanalysis failed"))};
     w.postMessage({id:2,text:data.revised});
    });
    if(token!==serial)return data;
    if(typeof again.spaced==="string"&&again.spaced!==data.revised&&again.spaced.replace(/\s/g,"")===data.revised.replace(/\s/g,"")){
     data.criterion_review.items.push({start:0,end:text.length,text,alternative:again.spaced,category:"복합 교정 후보",confidence_tier:"contextual",reason:"맞춤법 교정 결과를 형태소 분석으로 다시 검사한 띄어쓰기 제안입니다."});
     data.edits=[];data.revised=text;return data;
    }
   }
 }
 if(typos.length&&typeof correctedSpaced==="string"&&correctedSpaced!==text&&!data.edits.length&&!data.criterion_review.items.length){
   const corrected= [...typos].sort((a,b)=>b.start-a.start).reduce((s,t)=>s.slice(0,t.start)+t.alternative+s.slice(t.end),text);
   if(correctedSpaced.replace(/\s/g,"")===corrected.replace(/\s/g,"")&&correctedSpaced!==corrected){
    let alternative=correctedSpaced;
    try{const second=await checkInWorker(alternative,criterion,terms,token);if(token!==serial)return data;if(typeof second.revised==="string"&&second.edits?.length)alternative=second.revised;}catch(e){data.inspection_limited=true;}
    data.criterion_review.items.push({start:0,end:text.length,text,alternative,category:"복합 교정 후보",confidence_tier:"contextual",reason:"오탈자 교정 후 띄어쓰기와 맞춤법을 재검사한 제안입니다."});return data;
   }
 }
 if(spaced===text)for(const t of typos){if(!data.edits.some(e=>t.start<e.end&&e.start<t.end)&&!data.criterion_review.items.some(e=>t.start<e.end&&e.start<t.end))data.criterion_review.items.push(t);}
 if(typeof spaced==="string"&&spaced!==text&&spaced.replace(/\s/g,"")===text.replace(/\s/g,"")){
   data.criterion_review ||= {items:[]};
   data.criterion_review.items ||= [];
   if(!data.edits.length&&!data.criterion_review.items.length){
    let alternative=spaced;
    // Transfer verified same-length noun corrections across whitespace-only changes.
    const positions=Array.from(spaced.matchAll(/\S/gu),m=>m.index);
    const originalPositions=Array.from(text.matchAll(/\S/gu),m=>m.index);
    const mapped=[];
    for(const t of typos){
     const i=originalPositions.indexOf(t.start),j=originalPositions.indexOf(t.end-1);
     if(i<0||j<i||positions[j]-positions[i]!==j-i)continue;
     const start=positions[i],end=positions[j]+1;
     if(spaced.slice(start,end)===t.text)mapped.push({...t,start,end});
    }
    for(const t of mapped.sort((a,b)=>b.start-a.start))alternative=alternative.slice(0,t.start)+t.alternative+alternative.slice(t.end);
    try{
     const second=await checkInWorker(alternative,criterion,terms,token);
     if(token!==serial)return data;
     if(typeof second.revised==="string"&&Array.isArray(second.edits)&&second.edits.length)alternative=second.revised;
    }catch(e){data.inspection_limited=true;data.engine_warning=(data.engine_warning||"")+" 띄어쓰기 후 재검사를 완료하지 못했습니다.";}
    data.criterion_review.items.push({start:0,end:text.length,text,alternative,category:mapped.length?"복합 교정 후보":"띄어쓰기 후보",confidence_tier:"contextual",reason:"Kiwi 띄어쓰기·오탈자 분석 및 기존 맞춤법 규칙 재검사에 따른 제안입니다."});return data;
   }
   // Map changed whitespace to original character offsets, preserving independent rule edits.
   const scan=s=>{const chars=[],gaps=[];let gap="";for(let i=0;i<s.length;i++){if(/\s/u.test(s[i]))gap+=s[i];else{gaps.push(gap);chars.push(i);gap="";}}gaps.push(gap);return {chars,gaps};};
   const a=scan(text),b=scan(spaced);
   for(let i=1;i<a.chars.length;i++){
    if(a.gaps[i]===b.gaps[i])continue;
    const start=a.chars[i-1],end=a.chars[i]+1,original=text.slice(start,end),alternative=text[start]+b.gaps[i]+text[end-1];
    if(data.edits.some(e=>start<e.end&&e.start<end))continue;
    if(data.criterion_review.items.some(e=>Number.isInteger(e.start)&&start<e.end&&e.start<end))continue;
    data.criterion_review.items.push({start,end,text:original,alternative,category:"띄어쓰기 후보",confidence_tier:"contextual",reason:"Kiwi 형태소 분석에 따른 띄어쓰기 제안입니다."});
   }
  }
 }catch(e){w?.terminate();if(reusableKiwiWorker===w)reusableKiwiWorker=undefined;data.inspection_limited=true;data.engine_warning=(data.engine_warning||"")+" Kiwi 분석을 불러오지 못했습니다. 기존 규칙 검사만 제공했습니다."}
 finally{if(w){w.onmessage=null;w.onerror=null;if(!shared)w.terminate();}if(shared)kiwiBusy=false;}
 return data;
}
async function run(){if(running)return;const text=source.value;if(!text.trim()){reset();showStatus("입력 필요","warning");notice("검사할 문장을 먼저 입력해 주세요.","warning");source.focus();return}if(text.length>5000){reset();showStatus("입력 범위 초과","warning");notice("한 번에 최대 5,000자까지 검사할 수 있습니다.","warning");return}if(!/[가-힣]/u.test(text)){reset();showStatus("검사 대상 아님","warning");notice("한글이 포함된 문장을 입력해 주세요.","warning");return}
reset();running=true;const startedAt=performance.now();const token=++serial,criterion=mode,terms=protection?.value.split(",").map(x=>x.trim()).filter(Boolean).slice(0,50)||[];showStatus("검사 중","loading");setBusy(true);out.replaceChildren();const load=node("div","checker-loading");load.append(node("span","checker-spinner"),node("span","","문장을 분석하고 있습니다…"));out.append(load);
try{let data;try{data=await checkInWorker(text,criterion,terms,token)}catch(e){if(token!==serial)return;if(globalThis.AramV2Checker||globalThis.AramLocalChecker){data=(globalThis.AramV2Checker||globalThis.AramLocalChecker).checkText(text,{criterion,protected_terms:terms});data.criterion_review.items=data.criterion_review.items.filter(x=>x.category!=="오탈자 후보"&&x.category!=="띄어쓰기 후보");data.inspection_limited=true;data.engine_warning=(data.engine_warning||"")+" 백그라운드 검사 실패로 오탈자 및 추정 띄어쓰기 후보 탐색을 생략했습니다.";}else throw e}if(token!==serial)return;if(!data||typeof data.revised!=="string"||!Array.isArray(data.edits))throw Error("검사 결과 형식 오류");if(globalThis.ARAM_KIWI_ENABLED===true){
 const preliminary=node("div","checker-outcome");preliminary.setAttribute("role","status");preliminary.append(node("strong","checker-outcome-title","1차 규칙 검사 완료 · 정밀 검사 중"),node("p","checker-outcome-copy","아래는 임시 교정문입니다. 형태소 분석이 완료되면 최종 결과를 표시합니다."));const draft=node("p","checker-scope",data.revised);draft.style.whiteSpace="pre-wrap";preliminary.append(draft);out.replaceChildren(preliminary,load);result.classList.add("show");result.dataset.stage="preliminary";result.dataset.preliminaryMs=String(performance.now()-startedAt);showStatus("정밀 검사 중","loading");
 data=await kiwiReview(data,text,terms,criterion,token);
 }else{data.inspection_limited=true;data.engine_warning=(data.engine_warning||"")+" Kiwi 분석이 활성화되지 않아 기존 규칙만 검사했습니다.";}if(token!==serial)return;render(data,text,false)}catch(error){if(token!==serial)return;try{render(limited(text,terms,criterion),text,true,"자체 검사기 실행 오류")}catch{reset();showStatus("검사 실패","warning");notice("검사를 완료하지 못했습니다. 원문은 유지되었으니 다시 시도해 주세요.","warning")}}finally{if(token===serial){running=false;setBusy(false)}}}

source.addEventListener("input",()=>reset());protection?.addEventListener("input",()=>reset());for(const b of opts)b.addEventListener("click",()=>{mode=b.dataset.criterion||"basic";for(const o of opts){o.classList.toggle("active",o===b);o.setAttribute("aria-pressed",String(o===b))}if(note)note.textContent=notes[mode]||notes.basic;reset()});
check.addEventListener("click",run);
function clear(){if(source.value&&!window.confirm("작성한 내용을 지울까요?"))return;reset(true);source.dispatchEvent(new Event("input"));source.focus()}
$("newText")?.addEventListener("click",clear);$("resultNewText")?.addEventListener("click",clear);
async function clipboard(value){if(!value){toast("복사할 내용이 없습니다.");return}try{await navigator.clipboard.writeText(value);toast("복사했습니다.")}catch{toast("복사 권한이 없습니다. 직접 선택하여 복사해 주세요.")}}
$("copyText")?.addEventListener("click",()=>clipboard(source.value));copy?.addEventListener("click",()=>{if(valid)clipboard(edited.value)});$("pasteText")?.addEventListener("click",async()=>{try{const incoming=await navigator.clipboard.readText();if(incoming.length>5000&&!window.confirm("5,000자를 초과합니다. 앞부분만 붙여넣을까요?"))return;if(source.value.trim()&&!window.confirm("현재 글을 붙여넣은 내용으로 바꿀까요?"))return;source.value=incoming.slice(0,5000).replace(/[\uD800-\uDBFF]$/,"");source.dispatchEvent(new Event("input"));source.focus()}catch{toast("붙여넣기 권한이 없습니다. 키보드로 붙여넣어 주세요.")}});
edit?.addEventListener("click",()=>{if(!valid)return;edited.readOnly=!edited.readOnly;edit.textContent=edited.readOnly?"편집하기":"편집 완료";if(!edited.readOnly){if(preview)preview.hidden=true;edited.hidden=false;edited.focus();out.querySelectorAll(".checker-choice-actions button").forEach(b=>b.disabled=true)}else if(preview&&edited.value===renderedText){preview.hidden=false;edited.hidden=true;selectionSession?.refresh()}else{clearPreview();out.replaceChildren(node("p","checker-scope","교정문이 직접 편집되었습니다. 변경된 내용은 다시 검사해 주세요."))}});recheck?.addEventListener("click",()=>{if(!valid)return;if(edited.value.length>5000){toast("교정문이 5,000자를 초과합니다. 내용을 줄인 후 다시 검사해 주세요.");return}source.value=edited.value;source.dispatchEvent(new Event("input"));run()});reset();const requested=new URLSearchParams(location.search).get("mode");if(requested==="basic"||requested==="academic"){opts.find(b=>b.dataset.criterion===requested)?.click()}if(requested==="refine"){const extra=document.getElementById("extraWritingTools");if(extra)extra.open=true;document.getElementById("refinePanel")?.scrollIntoView({block:"start"})}
})();