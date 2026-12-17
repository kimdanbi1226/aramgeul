(()=>{"use strict";
// T02: bounded conversational spelling rules, independent of lexicon downloads.
const forms=new Map();
for(const [wrong,right] of [["갓","갔"],["왓","왔"],["봣","봤"],["햇","했"],["먹엇","먹었"],["읽엇","읽었"],["만낫","만났"],["알앗","알았"],["몰랏","몰랐"],["잇엇","있었"],["업엇","없었"],["좋앗","좋았"],["받앗","받았"],["보냇","보냈"],["기다렷","기다렸"],["틀렷","틀렸"],["됫","됐"],["됬","됐"],["샀","샀"]]){
 if(wrong===right)continue;
 for(const ending of ["어","어요","다","습니다","는데","지만","니","냐","지"])forms.set(wrong+ending,right+ending);
}
for(const [a,b] of [["모르게써","모르겠어"],["모르게써요","모르겠어요"],["알게써","알겠어"],["알게써요","알겠어요"],["괜찬아","괜찮아"],["괜찬아요","괜찮아요"],["어떻해","어떡해"],["잇어","있어"],["잇어요","있어요"],["업어","없어"],["업어요","없어요"]])forms.set(a,b);
// '업어' is a valid form of 업다; do not guess its meaning.
forms.delete("업어");forms.delete("업어요");
// 잇다 is a legitimate verb; avoid changing its stem or ambiguous short forms.
for(const w of ["잇어","잇어요","잇엇어","잇엇어요","잇엇다","잇엇습니다","잇엇는데","잇엇지만","잇엇니","잇엇냐","잇엇지"])forms.delete(w);
function collect(ctx){const edits=[];for(const m of ctx.text.matchAll(/[가-힣]+/gu)){const start=m.index,end=start+m[0].length;if(ctx.wordChar(ctx.text[start-1])||ctx.wordChar(ctx.text[end])||ctx.protectedAt(start,end))continue;let replacement=forms.get(m[0]);
// Compound 하다/되다 predicates: only explicitly malformed past-tense endings.
if(!replacement&&/^[가-힣]{2,}(?:햇|됬|됫)(?:습니다|어요|다|는데|지만|죠|고|지)$/.test(m[0])){
 replacement=m[0].replace(/(햇|됬|됫)(?=습니다$|어요$|다$|는데$|지만$|죠$|고$|지$)/u,x=>x==="햇"?"했":"됐");
}
// Unambiguous standalone spelling forms, with conservative particle boundaries.
if(!replacement)replacement=m[0].replace(/^(웬지|오랫만)(?=$|에$|이다$|입니다$)/u,x=>x==="웬지"?"왠지":"오랜만").replace(/^설겆이(?=$|를$|가$|는$|도$|만$|의$|에$)/u,"설거지");
// Restrict malformed formal endings to complete Hangul tokens.
if(!replacement||replacement===m[0])replacement=m[0].replace(/합니디$/u,"합니다");
// 뵈요 is not the contracted polite form of 뵈어요.
if(replacement===m[0])replacement=m[0].replace(/^뵈요$/u,"봬요");
// Distinguish the irregular verb 잇다 from 있다 only with a clear object context.
if(replacement===m[0]&&/^잇어(?:요)?$/u.test(m[0])&&/(?<![가-힣])(?:줄|선|끈|실|고리|문장|문단|이야기|맥|전통)(?:을|를)[ \t]+$/u.test(ctx.text.slice(0,start)))replacement=m[0].replace(/^잇어/u,"이어");
// Clear illness subject and malformed past form; avoid changing birth contexts.
if(replacement===m[0]&&/^낳았(?:으면|어요|습니다|다)$/u.test(m[0])&&/(?<![가-힣])(?:감기|병|몸살)(?:가|이)[ \t]+(?:빨리[ \t]+)?$/u.test(ctx.text.slice(0,start)))replacement=m[0].replace(/^낳았/u,"나았");
// Paired alternatives with an explicit choice cue, not retrospective -던지.
if(replacement===m[0]&&/^(?:먹|말|가|오|하|보|읽|쓰|사|팔|자|놀)던지$/u.test(m[0])){
 const clause=ctx.text.slice(Math.max(0,start-40),Math.min(ctx.text.length,end+40)).split(/[.!?\n]/u);
 const local=clause.find(x=>x.includes(m[0])&&/(?:마음대로|결정해|선택해|상관없)/u.test(x)&&/(?:먹던지|말던지|가던지|오던지|하던지|보던지|읽던지|쓰던지|사던지|팔던지|자던지|놀던지)[ \t]+(?:먹던지|말던지|가던지|오던지|하던지|보던지|읽던지|쓰던지|사던지|팔던지|자던지|놀던지)/u.test(x));
 if(local)replacement=m[0].replace(/던지$/u,"든지");
}
// Context-bound business typos: explicit object, complete predicate, no quotation.
if(replacement===m[0]&&!/[“”"'‘’]/u.test(ctx.text)){
 const prefix=ctx.text.slice(0,start);
 const pairs=[
 [/^작셩(?:합니다|했습니다|해요|했어요|한다|하다)$/u,/(?<![가-힣])(?:신청서|보고서|계약서|문서|서류)를[ \t]+$/u,"작셩","작성"],
 [/^확닌(?:합니다|했습니다|해요|했어요|한다|하다)$/u,/(?<![가-힣])(?:수량을|내용을|일정을|자료를|문서를|메일을)[ \t]+$/u,"확닌","확인"],
 [/^진헹(?:합니다|했습니다|해요|했어요|한다|하다)$/u,/(?<![가-힣])(?:회의|업무|행사|작업)를[ \t]+$/u,"진헹","진행"],
 [/^전덜(?:합니다|했습니다|해요|했어요|한다|하다)$/u,/(?<![가-힣])(?:결과를|내용을|자료를|문서를)[ \t]+$/u,"전덜","전달"],
 [/^조습니다$/u,/(?<![가-힣])(?:기분이|날씨가)[ \t]+$/u,"조습니다","좋습니다"],
 [/^검토합니댜$/u,/(?<![가-힣])(?:내역을|자료를|문서를|내용을)[ \t]+$/u,"합니댜","합니다"]
 ];
 for(const [form,context,wrong,right] of pairs)if(form.test(m[0])&&context.test(prefix)){replacement=m[0].replace(wrong,right);break;}
}
// Recover a malformed future/intention ending only when the corrected
// complete form is recognized by the inflection lexicon.
if(replacement===m[0]&&/겟(?:습니다|어요|다|지만|는데|죠)$/u.test(m[0])){
 const candidate=m[0].replace(/겟(?=습니다$|어요$|다$|지만$|는데$|죠$)/u,"겠");
 if(globalThis.AramV2Inflection?.has(candidate))replacement=candidate;
}
if(replacement===m[0])replacement=null;if(!replacement)continue;edits.push({start,end,original:m[0],replacement,category:"orthography",reason:"등록된 일상 용언 활용형의 표기 오류입니다.",sourceId:"T02-chat"})}return edits}
globalThis.AramChatSpelling={collect,lookup:w=>forms.get(w)||null,count:forms.size};})();