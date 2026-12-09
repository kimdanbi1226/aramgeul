(()=>{"use strict";
// Explicit grammatical boundaries, independent of the optional lexicon download.
const pronouns=["우리","저희","너희","당신","여러분","그들","이것","그것","저것","누구","무엇","나","너","저"];
const particles=["에게서","한테서","에게","한테","께서","에서","까지","부터","처럼","보다","하고","으로","은","는","이","가","을","를","에","의","도","만","과","와","로"];
const adverbs=["왜","어찌","어떻게","언제","어디서","어디에","무엇을","누구를","지금","아까","방금","오늘","내일","어제","다시","먼저","아직","이미","정말","너무","매우","계속","함께","직접","빨리","천천히"];
const fixed=new Set(["왜냐하면","왜곡","왜소","왜관","왜인","왜놈","왜색","왜란","오늘날","내일모레","다시마","먼저번","아직껏","지금껏","이제껏","너무나","정말로","함께하다","직접적","계속적","우리나라","우리말","우리집","대한민국","서울특별시","서울과학기술대학교","국민대학교","한국어","한글날","어린이날","국립국어원","나인웍스","아람글","삼성전자","현대자동차","카카오톡","네이버","제주도","경기도","인천광역시","부산광역시","고등학교","초등학교","중학교","대학교","대학원","연구개발","인공지능","데이터베이스","소프트웨어","포트폴리오"]);
const finiteForms=new Set("해 해야 해요 했다 합니다 하자 하지 한다 하는 하니 하냐 할까 가 가요 갔다 갑니다 가자 가지 가니 가냐 갈까 와 와요 왔다 오자 오니 오냐 봐 봐요 봤다 봅니다 보자 보니 보냐 볼까 먹어 먹어요 먹었다 먹자 먹니 먹냐 읽어 읽어요 읽었다 읽자 읽니 읽냐 죽여 죽여요 죽였다 죽이니 죽이냐 죽일까 만나 만나요 만났다 만나자 만나니 만나냐 좋아해 좋아해요 좋아했다 좋아합니다 좋아 좋아요 좋다 좋니 좋냐 싫어 싫어요 싫다 싫니 싫냐 알아 알아요 알았다 알지 아니 아냐 몰라 몰라요 몰랐다 모르니 모르냐 기다려 기다려요 기다렸다 기다리자 기다리니 생각해 생각해요 생각했다 확인해 확인해요 확인했다 확인했습니다 검토해 검토해요 검토했다 검토했습니다 작성해 작성했다 작성했습니다 연락해 연락했다 연락하자 말해 말해요 말했다 말하자 보여 보여요 보였다 도와 도와요 도왔다 도와줘 알려줘 알려주세요 보내 보내요 보냈다 보내줘 보내주세요 줘 줘요 줬다 주세요 있어 있어요 있었다 있습니다 없다 없어 없어요 없었다 없습니다 된다 돼 돼요 됐다 됩니다 안돼 안돼요 필요해 필요하다 괜찮아 괜찮아요".split(" "));
const conversationalGroups=[
"자 자요 잤어 잤어요 잤다 자니 자냐 자자 잘까 자야 자고",
"갔어 갔어요 왔어 왔어요 봤어 봤어요 먹었어 먹었어요 읽었어 읽었어요 썼어 썼어요",
"했어 했어요 했니 했냐 했지 했다고 해봐 해봐요 해보자",
"알았어 알았어요 몰랐어 몰랐어요 알겠어 알겠어요 모르겠어 모르겠어요",
"만났어 만났어요 기다렸어 기다렸어요 좋아했어 좋아했어요 싫어했어 싫어했어요",
"놀아 놀아요 놀았어 놀았어요 놀자 놀까 놀고 놀러",
"일어나 일어나요 일어났어 일어났어요 일어났다 일어나자",
"앉아 앉아요 앉았어 앉았다 앉자 서 서요 섰어 섰다",
"달려 달려요 달렸어 뛰어 뛰어요 뛰었어 뛰었다 걸어 걸어요 걸었어",
"사 사요 샀어 샀어요 샀다 사자 팔아 팔아요 팔았어 팔았다",
"마셔 마셔요 마셨어 마셨어요 마셨다 마시자",
"타 타요 탔어 탔어요 탔다 내려 내려요 내렸어 내렸다",
"끝내 끝내요 끝냈어 끝났다 끝났어 끝났어요 시작했어 시작했어요",
"전화해 전화해요 전화했어 전화했다 전화하자 연락했어 연락할게",
"도착해 도착했어 도착했어요 출발해 출발했어 출발했어요",
"보냈어 보냈어요 받았어 받았어요 줬어 줬어요 주었어",
"만들었어 만들었어요 만들자 찾았어 찾았어요 찾아봐 찾아봐요",
"기억해 기억나요 기억나 기억했어 잊었어 잊어버렸어",
"물어봐 물어봤어 물어보세요 대답해 대답했어 답장해 답장했어",
"울어 울었어 웃어 웃었어 화났어 화났어요 걱정돼 걱정돼요",
"보고싶어 보고싶어요 배고파 배고파요 배불러 배불러요 졸려 졸려요",
"재밌어 재밌어요 재미있어 재미있어요 재미없어 재미없어요",
"아파 아파요 아팠어 아팠어요 피곤해 피곤해요 힘들어 힘들어요",
"괜찮았어 괜찮았어요 맞아 맞아요 맞았어 틀렸어 틀렸어요",
"왜그래 왜그래요 그래 그래요 그랬어 그랬어요 그래야 그렇지",
"갈게 갈게요 올게 올게요 할게 할게요 볼게 볼게요 먹을게 먹을게요",
"기다릴게 기다릴게요 알려줄게 알려줄게요 보내줄게 보내줄게요",
"할래 할래요 갈래 갈래요 먹을래 먹을래요 볼래 볼래요",
"할거야 갈거야 올거야 볼거야 먹을거야",
"했는데 갔는데 왔는데 봤는데 먹었는데 좋았는데",
"하는데 가는데 오는데 보는데 먹는데 모르는데",
"확인했어 확인했어요 검토했어 검토했어요 작성했어 작성했어요 수정했어 수정했어요"
];
for(const group of conversationalGroups)for(const form of group.split(" "))finiteForms.add(form);
// Multiword forms that themselves require spacing must not become terminal predicate tokens.
for(const form of ["보고싶어","보고싶어요","왜그래","왜그래요","할거야","갈거야","올거야","볼거야","먹을거야","안돼","안돼요","해야","하는","하지","가지","알지","아니","아냐","놀러","했는데","갔는데","왔는데","봤는데","먹었는데","좋았는데","하는데","가는데","오는데","보는데","먹는데","모르는데","자야","자고","그래야"])finiteForms.delete(form);
const nounHeads=new Set("기분 사람 친구 학생 아이 어른 가족 부모님 선생님 교수님 대표님 고객 동료 직원 팀원 회사 학교 집 문서 보고서 자료 파일 내용 결과 작업 업무 회의 연구 논문 제품 서비스 디자인 계획 일정 문제 오류 질문 답변 연락 사진 이미지 책 밥 물 돈 시간 장소 버스 지하철 택시 자동차 공원 편의점 식당 카페 병원 약국 영화 영화관 음식 커피 우유 빵 아침 점심 저녁 숙제 시험 수업 공부 운동 여행 약속 생일 선물 휴대폰 핸드폰 전화 문자 메시지 메일 노래 음악 게임 축구 야구 산책 강아지 고양이 동생 형 누나 언니 오빠 엄마 아빠 어머니 아버지 선생님".split(" "));
function particleOK(head,p){const code=head.charCodeAt(head.length-1)-0xac00;if(code<0||code>11171)return false;const b=code%28;return ["은","이","을","과"].includes(p)?b!==0:["는","가","를","와"].includes(p)?b===0:p==="으로"?b!==0&&b!==8:p==="로"?b===0||b===8:true}
function nominal(s,onlyPronoun=false){if(["내가","네가","제가","누가"].includes(s))return true;for(const p of particles){if(!s.endsWith(p)||s.length<=p.length)continue;const h=s.slice(0,-p.length);if((pronouns.includes(h)||(!onlyPronoun&&(nounHeads.has(h)||fixed.has(h))))&&particleOK(h,p))return true}return false}
function finite(s){return finiteForms.has(s)||!!globalThis.AramV2Inflection?.analyze(s)?.some(x=>!["는","는지","ㄴ","ㄹ","은","을","기","고","지","거나","지만","던","으면","도","야","서"].includes(x.ending))}
function known(s){if(fixed.has(s))return true;for(const p of particles){if(s.endsWith(p)&&fixed.has(s.slice(0,-p.length))&&particleOK(s.slice(0,-p.length),p))return true}return !!globalThis.AramV2Compound?.recognizes(s)||!!globalThis.AramV2Lexicon?.lookup(s)||!!globalThis.AramV2Inflection?.analyze(s)?.length}
// Bounded exhaustive paths (at most six segments); never choose arbitrarily between competing parses.
const adverbSet=new Set([...adverbs,"같이","뭐","뭘","무슨","얼마나","가끔","항상","매일","그냥","아주","조금","더","잘","못","안"]);
const standalone=new Set(["우리","저희","너희","그거","이거","저거","아무것도","밥"]);
const multiPred=new Map([["가야해","가야 해"],["해야해","해야 해"],["전화해줘","전화해 줘"]]);
function typeOf(s){const t=[];if(adverbSet.has(s))t.push("adv");if(nominal(s)||standalone.has(s)||["오늘은","내일은","어제는"].includes(s))t.push("nom");if(finite(s)||multiPred.has(s))t.push("pred");return t}
function propose(word){if(word.length<2||word.length>40||known(word)||nominal(word))return [];const out=new Map();const cache=new Map();let visits=0;
function types(s){if(!cache.has(s))cache.set(s,typeOf(s));return cache.get(s)}
function walk(pos,parts,kinds){if(parts.length>6||out.size>12||++visits>3000)return;if(pos===word.length){if(parts.length<2)return;const shape=kinds.join(",");if(!/^(?:adv,|nom,)*(?:pred,)?$/.test(shape+","))return;const last=kinds.at(-1);if(last==="adv"||(!kinds.includes("nom")&&last!=="pred"))return;if(last==="nom"&&kinds.filter(x=>x==="nom").length>1){
 // Only an explicit pronominal subject followed by an object or location is accepted without a predicate.
 if(parts.length!==2||!["내가","네가","제가","누가","나는","너는","저는","우리는","저희는","너희는","그는","그녀는","니가","니는"].includes(parts[0])||!/(?:을|를|에|에서|에게|한테|으로|로)$/.test(parts[1]))return;
 }const replacement=parts.map(p=>multiPred.get(p)||p).join(" ");const auto=parts.length===2&&parts[0]==="왜"&&nominal(parts[1],true);out.set(replacement,{replacement,auto,reason:auto?"부사와 대명사·조사는 서로 다른 어절이므로 띄어 씁니다.":"부사·명사와 조사·용언의 결합 구조에서 공백이 빠졌을 가능성이 있습니다. 문맥을 확인하세요."});return}
for(let i=pos+1;i<=Math.min(word.length,pos+20);i++){const part=word.slice(pos,i);for(const kind of types(part)){const previous=kinds.at(-1);if(kind==="adv"&&previous==="pred")continue;if(kind==="nom"&&previous==="pred")continue;if(kind==="pred"&&i!==word.length)continue;walk(i,[...parts,part],[...kinds,kind])}}}
walk(0,[],[]);return visits>3000?[]:[...out.values()]}
function collect(ctx){const edits=[],review=[];for(const m of ctx.text.matchAll(/[가-힣]+/gu)){const start=m.index,end=start+m[0].length;if(ctx.protectedAt(start,end)||ctx.wordChar(ctx.text[start-1])||ctx.wordChar(ctx.text[end]))continue;const hits=propose(m[0]);if(hits.length!==1)continue;const h=hits[0];if(h.auto)edits.push({start,end,original:m[0],replacement:h.replacement,reason:h.reason,category:"spacing",sourceId:"V20-boundary"});else review.push({start,end,text:m[0],alternative:h.replacement,reason:h.reason,category:"띄어쓰기 검토",confidence:"review",sourceId:"V20-boundary"});}
return {edits,review}}
function prefixes(word){const result=new Set();function walk(pos,parts){if(parts.length>4||result.size>4)return;if(pos===word.length){if(parts.length)result.add(parts.join(" "));return}for(let i=pos+1;i<=Math.min(word.length,pos+20);i++){const w=word.slice(pos,i);if(nominal(w)||adverbSet.has(w))walk(i,[...parts,w])}}walk(0,[]);return [...result]}
globalThis.AramV2Boundary={collect,propose,known,prefixes,finiteCount:finiteForms.size,nounCount:nounHeads.size};})();