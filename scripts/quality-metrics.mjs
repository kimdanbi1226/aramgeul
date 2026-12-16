// Edit-level metrics require independently annotated gold edits and predicted edits.
export function evaluate(records){
 let tp=0,fp=0,fn=0,exact=0,clean=0,preserved=0,limited=0;
 const times=[];
 for(const r of records){
  if(!Array.isArray(r.gold)||!Array.isArray(r.predicted))throw Error('Missing edit annotations: '+r.id);
  const key=e=>JSON.stringify([e.start,e.end,e.replacement]);
  const g=new Set(r.gold.map(key)),p=new Set(r.predicted.map(key));
  for(const k of p)g.has(k)?tp++:fp++;
  for(const k of g)if(!p.has(k))fn++;
  if(!g.size){clean++;if(!p.size&&!r.limited)preserved++;}
  if(r.limited)limited++;
  if(!r.limited&&r.acceptedOutputs.includes(r.revised))exact++;
  if(Number.isFinite(r.elapsedMs))times.push(r.elapsedMs);
 }
 const ratio=(a,b)=>b?a/b:null;
 const precision=ratio(tp,tp+fp),recall=ratio(tp,tp+fn);
 times.sort((a,b)=>a-b);
 const quantile=q=>times.length?times[Math.ceil(q*times.length)-1]:null;
 return {count:records.length,tp,fp,fn,precision,recall,f1:precision===null||recall===null?null:precision+recall?2*precision*recall/(precision+recall):0,exactMatch:ratio(exact,records.length),cleanPreservation:ratio(preserved,clean),limitedRate:ratio(limited,records.length),latency:{median:quantile(.5),p95:quantile(.95)}};
}
