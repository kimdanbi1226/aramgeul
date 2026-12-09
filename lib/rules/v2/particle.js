(()=>{"use strict";
// V13: known noun heads and explicit particle/copula endings; never merge arbitrary unknown words.
const heads=new Set("학생 사람 친구 동료 직원 대표 교수 연구자 디자이너 개발자 담당자 지원자 사용자 고객 회사 학교 대학 대학원 집 책 밥 물 길 손 눈 말 일 문서 자료 파일 사진 이미지 보고서 계약서 견적서 제안서 신청서 계획 일정 업무 회의 연구 논문 분석 결과 제품 서비스 브랜드 디자인 프로젝트 기능 화면 버튼 오류 문제 의견 질문 답변 설명 요청 확인 검토 수정 자료집 결과물 작업물 사무실 연구실 회의실 사업 계획서 팀원 팀장 이름 주소 비용 금액 가격 시간 날짜 장소 아이 어른 나 저 우리 너 이것 그것 저것".split(" "));
for(const h of "엄마 아빠 어머니 아버지 동생 형 누나 언니 오빠 가족 부모님 선생님 교수님 버스 지하철 택시 자동차 공원 편의점 식당 카페 병원 약국 영화 영화관 음식 커피 우유 빵 아침 점심 저녁 숙제 시험 수업 공부 운동 여행 약속 생일 선물 휴대폰 전화 문자 메시지 메일 노래 음악 게임 산책 강아지 고양이".split(" "))heads.add(h);
const pairs=[["은","는"],["이","가"],["을","를"],["과","와"],["으로","로"]];
const all=["에게서","한테서","으로부터","에서부터","에게","한테","께서","에서","으로","까지","부터","처럼","보다","마다","은","는","이","가","을","를","에","의","도","만","과","와","로","께"];
const copula="이었는데|이었지만|이었으면|이었을|이겠어요|이겠습니다|이겠지|이겠다|이었죠|이죠|이니|이냐|이고요|인걸|인데|일까|일까요|일지|일지도|이었습니다|이었어요|이었으며|이었고|이었다|입니다|입니까|이지만|이므로|이니까|이라고|이라서|이라면|이라는|이어서|이고|이다|이에요|예요";
function particleFor(head,p){const h=globalThis.AramV2Hangul?.splitSyllable(head.at(-1));if(!h)return p;for(const [a,b] of pairs)if(p===a||p===b)return h.final&&(a!=="으로"||h.final!=="ㄹ")?a:b;return p}
function collect(ctx){const edits=[],review=[];const text=ctx.text;const boundary=(start,end)=>!ctx.wordChar(text[start-1])&&!ctx.wordChar(text[end])&&!ctx.protectedAt(start,end);function add(m,replacement,reason,mode){const start=m.index,end=start+m[0].length;if(!boundary(start,end)||replacement===m[0])return;const e={start,end,sourceId:"V13",reason};if(mode==="review")review.push({...e,text:m[0],alternative:replacement,category:"조사 검토",confidence:"review"});else edits.push({...e,original:m[0],replacement,category:"spacing"})}
const noun="[가-힣]{1,20}";
for(const m of text.matchAll(new RegExp("("+noun+")([ \\t]+)("+copula+")","gu"))){if(!heads.has(m[1]))continue;const h=globalThis.AramV2Hangul?.splitSyllable(m[1].at(-1));let tail=m[3];if(tail==="이에요"||tail==="예요")tail=h?.final?"이에요":"예요";add(m,m[1]+tail,"서술격 조사 ‘이다’와 그 활용형은 앞말에 붙여 씁니다.");}
for(const m of text.matchAll(new RegExp("("+noun+")([ \\t]+)("+all.join("|")+")","gu"))){if(!heads.has(m[1]))continue;const p=m[3];if(p==="이"||p==="가"||p==="로"||p==="와"||p==="과"||p==="도"||p==="만") {add(m,m[1]+particleFor(m[1],p),"조사로 쓰인 경우 앞말에 붙여 씁니다. 독립된 단어일 가능성을 문맥에서 확인하세요.","review");continue}add(m,m[1]+particleFor(m[1],p),"조사는 앞말에 붙여 쓰며 받침에 맞는 형태를 선택합니다.","review");}
for(const m of text.matchAll(/[가-힣]{2,22}/gu)){if(!boundary(m.index,m.index+m[0].length))continue;const word=m[0];if(heads.has(word)||globalThis.AramV2Lexicon?.lookup(word)||globalThis.AramV2Inflection?.has(word))continue;for(const p of ["으로","은","는","이","가","을","를","과","와","로"]){if(!word.endsWith(p))continue;const head=word.slice(0,-p.length);if(!heads.has(head))continue;const correct=particleFor(head,p);if(correct!==p)add(m,head+correct,"앞말의 받침에 맞는 조사 형태인지 확인하세요.","review");break}}
// Bounded conversational endings with omitted boundaries before dependent nouns.
const future="할|갈|올|볼|먹을|읽을|쓸|만날|살|받을|보낼|찾을|기다릴|알|만들|죽일|버릴|공부할|일할|확인할|검토할|작성할|수정할|연락할|전화할|사용할|이용할|준비할";
for(const m of text.matchAll(new RegExp("("+future+")([ \\t]*)(거야|거예요|거죠|겁니다|건가요|건지|거니|거냐|건가|거라고|거면|거고)","gu"))){add(m,m[1]+" "+m[3],"의존 명사 ‘거’와 그 결합형은 앞의 관형어와 띄어 씁니다.");}
for(const m of text.matchAll(/(보고|먹고|읽고|쓰고|가고|오고|놀고|자고|만나고|하고|알고|듣고|걷고|쉬고|사고|마시고|배우고|말하고)([ \t]*)(싶었어요|싶습니다|싶어요|싶었다|싶었어|싶으면|싶은|싶어|싶다|싶지)/gu)){add(m,m[1]+" "+m[3],"‘-고 싶다’ 구성에서 보조 형용사는 앞말과 띄어 씁니다.");}
// Multiple fragments of a common copula ending.
for(const m of text.matchAll(/([가-힣]{1,20})[ \t]+입[ \t]+니[ \t]*다/gu)){if(heads.has(m[1]))add(m,m[1]+"입니다","서술격 조사 활용형 내부에는 공백을 넣지 않습니다.");}
return {edits,review}}
globalThis.AramV2Particle={collect,particleFor,headCount:heads.size};})();