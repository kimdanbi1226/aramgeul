import {diagnose} from './lib/pipeline/readability.js';
const source=document.getElementById('text'), panel=document.getElementById('diagnosisPanel');
if(source&&panel){
 const result=panel.querySelector('[data-report]'),status=panel.querySelector('[data-diagnosis-status]');
 function render(){
  const d=diagnose(source.value); result.replaceChildren();
  if(!source.value.trim()){status.textContent='원문을 입력하면 문장 통계를 확인할 수 있습니다.';return;}
  status.textContent='원문 기준 분석 · 문장 경계 및 어휘는 추정값입니다.';
  const metrics=document.createElement('dl');metrics.className='diagnosis-grid';
  for(const [label,value] of [['글자 수',d.characters],['공백 제외',d.nonspace],['어절 수',d.words],['문장 수',d.sentences],['문단 수',d.paragraphs],['평균 문장 길이',`${d.average}어절`]]){const box=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;box.append(dt,dd);metrics.append(box);}result.append(metrics);
  const lines=[`장문 검토 (25어절 이상): ${d.long.length}개`, `반복 어휘 (3회 이상): ${d.repeated.map(x=>`${x.word} ${x.count}회`).join(', ')||'없음'}`,`종결 표현: ${d.mixedEndings?'혼용 가능성 — 문서 유형에 맞는지 검토':'등록된 유형 간 혼용 미검출'}`,`주요 접속 표현: ${d.connectors}회`];
  const ul=document.createElement('ul');for(const line of lines){const li=document.createElement('li');li.textContent=line;ul.append(li);}result.append(ul);
  for(const s of d.long.slice(0,5)){const p=document.createElement('p');p.textContent=`${s.words}어절 · ${s.sentence}`;result.append(p);}
 }
 panel.querySelector('button').addEventListener('click',render);source.addEventListener('input',render);document.querySelectorAll('#newText,#resultNewText').forEach(b=>b.addEventListener('click',render));render();
}
