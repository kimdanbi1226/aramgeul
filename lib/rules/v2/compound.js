(()=>{"use strict";
// Explicit lexicalized compounds, not an exhaustive list of Korean compounds.
const groups=[
["생활","손목 발목 손가락 발가락 손톱 발톱 손수건 손잡이 손바닥 발바닥 머리카락 눈썹 눈동자 콧물 눈물 입술 목소리 나뭇잎 나뭇가지 산들바람 햇빛 달빛 별빛 물줄기 물고기 책가방 책상 책장 책갈피 냉장고 세탁기 청소기 전자레인지 우체국 도서관 운동장 수영장 지하철 고속도로 횡단보도 주차장 신호등 휴대전화 스마트폰"],
["업무","보고서 계약서 견적서 신청서 제안서 확인서 청구서 요청서 안내문 회의록 사업계획서 연구계획서 결과보고서 작업물 결과물 산출물 거래처 담당자 책임자 지원자 이용자 사용자 소비자 생산자 구매자 판매자 공급자 개발자 연구자 디자이너 관리자 홈페이지 검색창 입력창 결과창 데이터베이스 저장장치 그래픽카드 소스코드 개인정보 비밀번호 전화번호 이메일 계좌번호"],
["학술","상관관계 인과관계 표준편차 표준오차 신뢰구간 모집단 귀무가설 대립가설 회귀분석 분산분석 요인분석 메타분석 정규분포 결측값 이상치 참고문헌 연구자 연구실 대학원 학술지 논문집 학위논문"],
["기타","띄어쓰기 맞춤법 오탈자 순우리말 한자어 외래어 고유명사 형태소 문장부호 마침표 물음표 느낌표 따옴표 어휘력 독해력 이해력 사고력 판단력 창의력 표현력 집중력 기억력 설득력 경쟁력 생산성 효율성 정확성 안정성 신뢰성 접근성 가독성 독창성 다양성 유용성 내구성 타당성 일관성"]
];
const known=new Map();for(const [domain,raw] of groups)for(const word of raw.split(" "))known.set(word,{word,domain});
const derived=new Map();
const prefixes=[["재","작성 검토 확인 제출 신청 발급 등록 구성 설계 개발 제작 사용 활용 이용 계산 산정 평가 분석 조사 검사 설정 설치 배치 정리 조정 시행 운영 협상 계약 심사 편성 편집 인쇄 촬영 수집 분류 구성 배포 실행 시작 개편 정비 건설 정립 확립 선정 지정 승인 개정"],["미","완료 제출 등록 신청 확인 검수 지급 납부 결제 배송 개봉 사용 공개 확정 승인 선정 처리 해결 이행 반환 수령 접수 발급 설치 적용"],["비","공개 공식 정규 대면 접촉 영리 과세 가역 대칭 독립"],["불","가능 필요 적절 정확 완전 투명 안정 충분 합리 공정 법 규칙 연속 일치 균형 만족"],["무","관심 계획 질서 의미 가치 효력 제한 조건 책임 기한 자격 소유 의식 응답"],["초","고속 대형 소형 경량 단기 장기 고층 저온 고온 정밀"]];
for(const [affix,raw] of prefixes)for(const base of raw.split(" "))derived.set(affix+base,{type:"prefix",base,affix});
const suffixes=[["자","연구 개발 지원 이용 사용 소비 생산 구매 판매 공급 신청 참여 응답 발표 작성 등록 운영 관리 담당 책임 소유 방문 창작 저작 번역 편집 심사 평가 근로 노동 사업 투자 제작 설계"],["성","정확 안정 신뢰 접근 유용 다양 일관 타당 적절 독창 실용 지속 효율 생산 경제 객관 주관 구체 추상 일반 특수 보편 개별 유연 탄력 확장 호환 보안 안전 가능 필요 내구 내열 내수 내화"],["력","이해 표현 사고 판단 집중 기억 창의 독해 어휘 설득 경쟁 생산 실행 행동 대응 적응 회복 추진 기획 분석 관찰 연구 개발 기술 협상 구성"],["화","자동 전산 정보 디지털 표준 단순 간소 체계 조직 구조 최적 효율 전문 산업 세계 국제 지역 고급 대중 일반 보편 다양 시각 영상 입체 구체 추상 현실 정상 활성 비활성 안정 자유 합리 민주 현대 기계"],["적","논리 체계 과학 기술 학술 실무 이론 경험 실험 분석 종합 객관 주관 구체 추상 일반 특수 보편 개별 개념 구조 기능 시각 문화 사회 경제 정치 역사 법 윤리 도덕 정책 행정 제도 전통 현대 현실 이상 적극 소극 능동 수동 직접 간접 긍정 부정 일시 지속 영구 단기 장기 반복 연속 독립 창의 독창"]];
for(const [affix,raw] of suffixes)for(const base of raw.split(" "))derived.set(base+affix,{type:"suffix",base,affix});
function analyze(word){word=String(word).normalize("NFC");const results=[];if(known.has(word))results.push({type:"compound",surface:word,lemma:word,pos:"명사",confidence:"registered",domain:known.get(word).domain});if(derived.has(word)){const d=derived.get(word);results.push({type:"derived",surface:word,lemma:word,base:d.base,affix:d.affix,affixType:d.type,pos:d.affix==="적"?"관형사·명사 후보":"명사 후보",confidence:"candidate"})}return results}
globalThis.AramV2Compound={analyze,recognizes:w=>analyze(w).length>0,get compoundCount(){return known.size},get derivedCount(){return derived.size}};
})();