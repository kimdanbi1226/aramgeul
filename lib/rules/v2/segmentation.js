(()=>{"use strict";
// V09: split only a registered noun+particle followed by a registered finite predicate.
// All inferred boundaries are proposals, not unconditional corrections.
const heads=new Set("문서 자료 보고서 계약서 견적서 제안서 신청서 결과물 작업물 계획 일정 내용 정보 파일 사진 이미지 화면 버튼 기능 오류 문제 결과 연구 분석 데이터 논문 학생 사람 친구 고객 제품 서비스 회사 학교 집 책 밥 물 의견 질문 답변 설명 요청 회의 발표 연락 확인 수정 검토 준비 업무 사업 디자인 브랜드 프로젝트 담당자 대표 팀원".split(" "));
const particles=["에서","에게","으로","까지","부터","은","는","이","가","을","를","에","도","만","로"];
const endings=["습니다","습니까","어요","아요","겠다","었다","았다","였다","했다","한다","된다","했다","하다","한다","다","고","지만","면","서","요"];
const finite=w=>globalThis.AramV2Inflection?.analyze(w).some(a=>endings.some(e=>w.endsWith(e)))||false;
function proposals(word){const morph=globalThis.AramV2Morphology,lex=globalThis.AramV2Lexicon,compound=globalThis.AramV2Compound;if(word.length<5||word.length>32||morph?.recognizes(word)||lex?.lookup(word)||compound?.recognizes(word))return [];const hits=[];
for(let i=2;i<=word.length-2;i++){const left=word.slice(0,i),right=word.slice(i);if(!finite(right))continue;for(const p of particles){if(!left.endsWith(p))continue;const stem=left.slice(0,-p.length);if(!heads.has(stem))continue;if(!morph?.analyzeToken(left).some(a=>a.type==="particle"&&a.lemma===stem&&a.particle===p))continue;hits.push({word:left+" "+right,left,right,reason:"명사·조사 결합과 뒤의 등록된 용언 사이에 공백이 필요할 가능성이 있습니다."});break;}}
return [...new Map(hits.map(x=>[x.word,x])).values()]}
function collect(ctx,edits){const items=[];for(const m of ctx.text.matchAll(/[가-힣]+/gu)){const start=m.index,end=start+m[0].length;if(ctx.protectedAt(start,end)||ctx.wordChar(ctx.text[start-1])||ctx.wordChar(ctx.text[end])||edits.some(e=>start<e.end&&end>e.start))continue;const hits=proposals(m[0]);if(hits.length!==1)continue;items.push({text:m[0],start,end,category:"띄어쓰기 후보",alternative:hits[0].word,reason:hits[0].reason+" 문맥을 확인한 후 적용하세요.",confidence:"review",sourceId:"V09"});if(items.length>=100)break}return items}
globalThis.AramV2Segmentation={proposals,collect};})();