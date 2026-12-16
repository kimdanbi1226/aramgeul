import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {createHash} from 'node:crypto';
const [input,output,permission]=process.argv.slice(2);
if(!input||!output||!permission)throw Error('Usage: node scripts/import-benchmark.mjs INPUT OUTPUT PERMISSION_RECORD');
const root=resolve('.');
if(resolve(output)===root||resolve(output).startsWith(root+sep))throw Error('Keep external benchmark output outside the public repository');
const auth=JSON.parse(readFileSync(permission,'utf8'));
if(auth.source!=='K-NCT'||auth.evaluationAllowed!==true||!auth.evidence||!auth.license)throw Error('Documented evaluation permission required');
const raw=readFileSync(input,'utf8'),rows=JSON.parse(raw);
if(!Array.isArray(rows))throw Error('Expected JSON array');
const seen=new Set(),result=[];
for(const r of rows){
 if(!Number.isInteger(r.index)||typeof r.error_sentence!=='string'||typeof r.correct_sentence!=='string'||!r.error_sentence.trim()||!r.correct_sentence.trim())throw Error('Invalid record');
 if(seen.has(r.index))throw Error('Duplicate index');seen.add(r.index);
 result.push({id:'knct-'+r.index,groupId:createHash('sha256').update(r.correct_sentence.normalize('NFC').replace(/\s+/gu,'')).digest('hex'),split:'external-diagnostic',input:r.error_sentence,acceptedOutputs:[r.correct_sentence],category:r.error_type,domain:r.domain,style:r.style,source:'K-NCT',license:auth.license,reviewStatus:'source-reference',gold:null});
}
writeFileSync(output,result.map(r=>JSON.stringify(r)).join('\n')+'\n',{flag:'wx'});
console.log(JSON.stringify({count:result.length,sha256:createHash('sha256').update(raw).digest('hex'),note:'Sentence reference only; edit-level gold annotation not supplied'}));
