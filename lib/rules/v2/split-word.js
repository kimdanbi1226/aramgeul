(()=>{"use strict";
// V10: curated split-word candidates. Never merge arbitrary dictionary matches.
const words=new Set("데이터베이스 홈페이지 소프트웨어 하드웨어 프레젠테이션 인포그래픽 타이포그래피 일러스트레이션 포트폴리오 인터페이스 개인정보 비밀번호 휴대전화 도서관 냉장고 세탁기 전자레인지 횡단보도 주차장 보고서 계약서 견적서 신청서 연구계획서 사업계획서 회의록 맞춤법 띄어쓰기 참고문헌 표준편차 상관관계 회귀분석 감사합니다 확인했습니다 검토했습니다 작성했습니다 전달했습니다 수정했습니다 완료했습니다 진행했습니다 제출했습니다 연락드리겠습니다 안녕하세요 죄송합니다 알겠습니다".split(" "));

// V20-04: inspect windows of two to four adjacent pieces without crossing line breaks.
const predicateForms=new Set("감사합니다 감사합니다요 죄송합니다 안녕하세요 안녕하십니까 알겠습니다 모르겠습니다 확인했습니다 검토했습니다 작성했습니다 수정했습니다 전달했습니다 완료했습니다 진행했습니다 제출했습니다 연락드리겠습니다 고맙습니다 괜찮습니다 괜찮아요 고마워요 미안합니다 미안해요 사랑합니다 좋아합니다 죽이려고 죽이려는 버리려고 버리려는 버릴게 버릴까요 버렸습니다 버렸어요 버렸어 기다리겠습니다 기다렸습니다 만나겠습니다 만났습니다 하겠습니다 했습니다 먹었습니다 읽었습니다 갔습니다 왔습니다 되었습니다 되겠습니다 알려드리겠습니다 보내드리겠습니다 부탁드립니다 수고하셨습니다 반갑습니다 축하합니다 축하드립니다".split(" ").filter(x=>x!=="감사합니다요"));
const tails=["에게서","한테서","으로부터","에서부터","에게","한테","으로","에서","까지","부터","처럼","보다","마다","은","는","이","가","을","를","에","의","도","만","과","와","로"];
const compounds=new Set([...words].filter(x=>!predicateForms.has(x)));
function identify(joined){if(predicateForms.has(joined))return {word:joined,kind:"predicate"};if(compounds.has(joined))return {word:joined,kind:"compound"};for(const t of tails){if(joined.endsWith(t)&&compounds.has(joined.slice(0,-t.length)))return {word:joined,kind:"compound"}}return null}
function collect(ctx,edits=[]){const items=[],tokens=[...ctx.text.matchAll(/[가-힣]{1,20}/gu)];for(let i=0;i<tokens.length;i++){const start=tokens[i].index;let joined=tokens[i][0],hits=[];for(let j=i+1;j<Math.min(tokens.length,i+4);j++){const prev=tokens[j-1],cur=tokens[j],gap=ctx.text.slice(prev.index+prev[0].length,cur.index);if(!/^[ \t]+$/.test(gap))break;joined+=cur[0];if(joined.length>25)break;const end=cur.index+cur[0].length;if(ctx.wordChar(ctx.text[start-1])||ctx.wordChar(ctx.text[end])||ctx.protectedAt(start,end)||edits.some(e=>start<e.end&&end>e.start))continue;const hit=identify(joined);if(hit)hits.push({text:ctx.text.slice(start,end),start,end,category:"띄어쓰기 검토",alternative:hit.word,reason:hit.kind==="predicate"?"등록된 용언 활용형 내부에 공백이 들어갔습니다. 문맥을 확인하고 붙여 쓰세요.":"등록된 단어 또는 조사 결합 내부에 공백이 있습니다. 문맥을 확인하세요.",confidence:"review",sourceId:"V20-04"});}
if(hits.length===1)items.push(hits[0]);if(items.length>=100)break}
return items}
globalThis.AramV2SplitWord={collect,wordCount:new Set([...words,...predicateForms]).size};
})();