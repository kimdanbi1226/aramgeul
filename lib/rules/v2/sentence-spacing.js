(()=>{"use strict";
// V20-07: whitespace-only staged repair of individual contiguous Korean runs.
// All inferred composite repairs remain review proposals; original UTF-16 offsets are retained.
function collect(ctx,edits=[]){
 const items=[]; const overlap=(a,b)=>a.start<b.end&&a.end>b.start;
 const boundary=globalThis.AramV2Boundary, particle=globalThis.AramV2Particle, dependent=globalThis.AramV2Dependent, auxiliary=globalThis.AramV2Auxiliary;
 if(!boundary||!particle)return items;
 for(const m of ctx.text.matchAll(/[가-힣]{2,40}/gu)){
  const start=m.index,end=start+m[0].length,original=m[0];
  if(ctx.wordChar(ctx.text[start-1])||ctx.wordChar(ctx.text[end])||ctx.protectedAt(start,end)||edits.some(e=>overlap(e,{start,end}))||boundary.known(original))continue;
  const alternatives=new Set();
  // Split the run into a grammatically recognized prefix and a suffix that has its own spacing rule.
  // Require a unique candidate for each stage and never edit characters.
  for(let i=1;i<original.length-1;i++){
   const left=original.slice(0,i),right=original.slice(i);
   let c;try{c=globalThis.AramV2Core.prepare(right,{criterion:ctx.criterion})}catch{continue}
   const candidates=[...particle.collect(c).edits,...(dependent?.collect(c).edits||[]),...(auxiliary?.collect(c).edits||[])].filter(e=>e.start===0&&e.end===right.length&&e.replacement.replace(/[ \t]/g,"")===right);
   const endings=[...new Set(candidates.map(e=>e.replacement))];if(endings.length!==1)continue;
   const prefixes=boundary.prefixes(left);
   if(prefixes.length!==1)continue;
   alternatives.add(prefixes[0]+" "+endings[0]);
  }
  if(alternatives.size===1)items.push({start,end,text:original,alternative:[...alternatives][0],category:"연속 띄어쓰기 검토",reason:"한 어절 안의 조사 결합과 뒤의 의존 명사 또는 보조 용언을 함께 분석했습니다. 문맥을 확인한 후 적용하세요.",confidence:"review",sourceId:"V20-07"});
  if(items.length>=100)break;
 }
 return items
}
globalThis.AramV2SentenceSpacing={collect};})();