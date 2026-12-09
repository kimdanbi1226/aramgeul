# S01 — 범용 형태소 분석기 도입 결정 기록

작성일: 2026-12-02

## 결정
Kiwi의 공식 WASM 바인딩 kiwi-nlp를 1차 검증 대상으로 선정한다. 기존 자체 엔진은 보조 규칙 및 장애 시 제한적 대체 검사로 유지한다. 실제 라이브러리 및 모델은 아직 설치하지 않는다.

## 근거
- https://github.com/bab2min/Kiwi : 형태소 분석, 모델, 오타 후보 및 WASM 지원.
- https://github.com/bab2min/Kiwi/tree/main/bindings/wasm : KiwiBuilder, 모델 파일, npm kiwi-nlp.
- https://github.com/bab2min/Kiwi/releases : v0.24.0 릴리스에서 WASM space/glue 구현.
- https://bab2min.github.io/kiwipiepy/v0.16.2/kr/ : Python space(reset_whitespace=True) 동작. WASM 시그니처와 동등하다고 가정하지 않는다.
- https://github.com/bab2min/Kiwi/blob/main/NOTICE : 최신 소스 및 모델의 Apache-2.0 고지. v0.23.2 이하 LGPL 적용; 실제 배포할 고정 버전의 LICENSE/NOTICE 별도 확인.
- https://github.com/haven-jeon/PyKoSpacing : 대체 띄어쓰기 모델; GPL-3.0 및 Python 의존성.

## 목표 구조
원문 → 보호 범위 분리 → Kiwi WASM 문장/형태소 분석 및 공백 후보 → 문자 보존 및 원문 위치 검증 → 기존 규칙 검사와 충돌 해결 → 교정/검토 구분 → UI.
문서 본문은 원칙적으로 브라우저 내에서 처리하며 외부 분석 API로 전송하지 않는다.
공백 교정은 공백 제외 문자열이 동일한 경우에만 적용한다. 구어체/표준어 교정은 별도 검토 후보로 유지한다. URL, 인용문, 사용자 보호어, 줄바꿈을 유지한다.

## S02 진입 조건
1. 실제 kiwi-nlp 고정 버전, WASM space API, 모델 호환 버전 확인.
2. 같은 출처에 배포할 모델/wasm 자산과 정확한 배포 용량, LICENSE/NOTICE 확인.
3. 독립 Web Worker의 초기화, 취소, 타임아웃 및 실패 표시 검증.
4. 기존 문장 보존·오류 검출 테스트와 새 사례를 비교한다.
5. Kiwi가 검증되기 전에는 기존 배포 검사 경로를 교체하지 않는다.

## 검증 사례
- 내가 니를왜 죽여? → 공백만: 내가 니를 왜 죽여? (구어체는 별도 검토)
- 너를내 가 왜? → 너를 내가 왜?
- 내가 왜너를 죽여? → 내가 왜 너를 죽여?
- 오늘나는학교에갔어 → 오늘 나는 학교에 갔어
- 정상 문장, 고유명사, 숫자, 줄바꿈, 보호어를 포함한 대조 사례.
위 결과는 목표값이며 Kiwi의 실제 실행 결과가 아니다.

## 한계
WASM 패키지 및 모델 파일은 아직 가져오지 않았고, 실제 브라우저 성능/정확도는 미측정이다. 기존 1,697개 회귀 테스트의 전체 실행 결과도 미확인이다.
