import {readFileSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {evaluate} from './quality-metrics.mjs';
const [file,output,url='http://localhost:8765/checker.html']=process.argv.slice(2);
if(!file||!output)throw Error('Usage: node scripts/run-benchmark.mjs DATA.jsonl REPORT.json [local URL]');
if(!['localhost','127.0.0.1'].includes(new URL(url).hostname))throw Error('Use local checker only for benchmark privacy');
const rows=readFileSync(file,'utf8').split(/\r?\n/).filter(Boolean).map(JSON.parse);
const ids=new Set();
for(const r of rows){if(!r.id||ids.has(r.id)||typeof r.input!=='string'||!Array.isArray(r.acceptedOutputs)||!r.acceptedOutputs.length)throw Error('Invalid or duplicate benchmark record');ids.add(r.id);}
const browser=await chromium.launch({headless:true});const records=[];
try{
 const page=await browser.newPage();
 await page.addInitScript(()=>{globalThis.ARAM_BENCHMARK_CAPTURE=true;});
 await page.goto(url);
 for(const r of rows){
  await page.locator('#text').fill(r.input);
  await page.evaluate(()=>{globalThis.ARAM_BENCHMARK_RESULT=null;});
  const started=Date.now();
  try{
   await page.locator('#check').click();
   await page.waitForFunction(()=>document.querySelector('#result').dataset.ready==='true'&&globalThis.ARAM_BENCHMARK_RESULT!==null,{},{timeout:90000});
   const capture=await page.evaluate(()=>globalThis.ARAM_BENCHMARK_RESULT);
   if(capture.input!==r.input)throw Error('Stale capture');
   records.push({...r,...capture,elapsedMs:Date.now()-started});
  }catch(e){records.push({...r,limited:true,failed:true,revised:r.input,automatic:[],suggested:[],elapsedMs:Date.now()-started,error:String(e)});await page.reload();}
 }
}finally{await browser.close();}
// Apply candidates in engine order, without consulting references.
for(const r of records){
 const selected=[...r.automatic];
 for(const e of r.suggested){
  if(selected.some(x=>x.start<e.end&&e.start<x.end))continue;
  selected.push(e);
 }
 let cursor=0,out='';
 for(const e of selected.sort((a,b)=>a.start-b.start)){out+=r.input.slice(cursor,e.start)+e.replacement;cursor=e.end;}
 r.candidateOutput=out+r.input.slice(cursor);
 r.autoMatch=!r.limited&&r.acceptedOutputs.includes(r.revised);
 r.candidateMatch=!r.limited&&r.acceptedOutputs.includes(r.candidateOutput);
 r.clean=r.acceptedOutputs.includes(r.input);
 r.cleanPreserved=r.clean&&!r.limited&&r.revised===r.input&&!r.suggested.length&&!r.unscoredReviews;
 if(process.env.ARAM_PUBLIC_DIAGNOSTICS==='1'&&r.split==='development')console.log('DEV_CASE '+JSON.stringify({id:r.id,category:r.category,input:r.input,expected:r.acceptedOutputs,revised:r.revised,candidateOutput:r.candidateOutput,autoMatch:r.autoMatch,candidateMatch:r.candidateMatch,clean:r.clean,cleanPreserved:r.cleanPreserved,suggested:r.suggested,unscoredReviewDetails:r.unscoredReviewDetails,limited:r.limited,elapsedMs:r.elapsedMs}));
}
const categories={};
for(const r of records){const b=categories[r.category]||={total:0,automaticMatch:0,candidateMatch:0,clean:0,cleanPreserved:0};b.total++;b.automaticMatch+=Number(r.autoMatch);b.candidateMatch+=Number(r.candidateMatch);b.clean+=Number(r.clean);b.cleanPreserved+=Number(r.cleanPreserved);}
console.log('DEV_CATEGORY_SUMMARY '+JSON.stringify(categories));
const annotated=records.filter(r=>Array.isArray(r.gold)&&r.reviewStatus==='verified');
const report={count:records.length,failed:records.filter(r=>r.failed).length,limited:records.filter(r=>r.limited).length,automaticReferenceMatch:records.filter(r=>!r.limited&&r.acceptedOutputs.includes(r.revised)).length,verifiedEditCount:annotated.length,automaticMetrics:annotated.length?evaluate(annotated.map(r=>({...r,predicted:r.automatic,unscoredReviews:0}))):null,suggestionMetrics:annotated.length?evaluate(annotated.map(r=>({...r,predicted:r.suggested,revised:r.candidateOutput}))):null,records};
writeFileSync(output,JSON.stringify(report,null,2),{flag:'wx'});
console.log(JSON.stringify({...report,records:undefined}));
