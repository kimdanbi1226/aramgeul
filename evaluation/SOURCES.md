# 외부 평가 데이터 후보

- K-NCT: https://github.com/seonminkoo/K-NCT — 3000건, 오류 삽입 기반. 논문 DOI 10.1109/ACCESS.2022.3219448. 저장소에서 데이터 자체의 명시적 이용 허락을 확인하기 전 재배포 금지.
- 국립국어원 맞춤법 교정 말뭉치 2021/2022: https://kli.korean.go.kr/ — 2021년 교육데이터 포털 메타데이터는 CC0로 표시하나 원 제공기관의 실제 약관과 버전 확인 필요.
- Standard Korean GEC: https://github.com/soyoung97/Standard_Korean_GEC — 신청 양식 필요. ACL 2023 https://aclanthology.org/2023.acl-long.371/ . 14개 오류 유형.
- KoLLA v2.0: https://kaist-mlplab.github.io/korean-learner-corpus/ — 복수 참조 정답, 이용 조건 확인 필요.
- 학습자 오류 주석 말뭉치: https://kcorpus.korean.go.kr/ — 이용 약정 범위 준수, 제3자 재배포 금지.

현재 원본 데이터 미확보. 외부 평가 자료는 개발 데이터와 분리하며 최종 평가 전 규칙 튜닝에 사용하지 않는다. 정상 문장과 허용 표기 별도 검수 필요. 공개 Pages 배포에 원본 평가 자료를 포함하지 않는다.

## 공식 저장소 재확인
K-NCT README의 License 항목은 비어 있으며 별도 LICENSE 파일도 목록에 없다. Standard Korean GEC README는 Kor-Learner와 Kor-Native의 비상업적 이용 제한을 명시한다. 코드 라이선스와 데이터 이용 조건을 구분한다. K-NCT JSON의 공식 필드는 index, error_sentence, correct_sentence, domain, style, syllable, phrase, number of error, error_type이다. scripts/import-benchmark.mjs는 이용 허락 기록이 있는 경우에만 저장소 외부 경로로 변환한다. 원본 및 변환 자료는 미확보 상태이며 편집 단위 정답은 별도 주석 필요.
