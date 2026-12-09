// Descriptive, local-only metrics; not a linguistic grade or correctness score.
export function diagnose(text) {
 if(typeof text!=='string'||text.length>5000) throw new RangeError('입력은 5,000자 이하로 제한됩니다.');
 const words=s=>s.trim().split(/\s+/u).filter(Boolean);
 const sentences=text.split(/(?<=[.!?。！？])\s+|\n+/u).map(s=>s.trim()).filter(s=>/[\p{L}\p{N}]/u.test(s));
 const paragraphs=text.trim()?text.trim().split(/\n\s*\n/u).filter(s=>s.trim()).length:0;
 const lengths=sentences.map(s=>words(s).length);
 const freq=new Map();
 for(const w of text.match(/[가-힣]{2,}/gu)||[]) freq.set(w,(freq.get(w)||0)+1);
 const repeated=[...freq].filter(([,n])=>n>=3).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'ko')).slice(0,10).map(([word,count])=>({word,count}));
 const long=sentences.map((sentence,i)=>({sentence,words:lengths[i]})).filter(s=>s.words>=25);
 const endings={formal:0,plain:0,polite:0};
 for(const s of sentences){const t=s.replace(/[.!?。！？\s]+$/u,''); if(/(?:니다|십시오|니까)$/u.test(t))endings.formal++;else if(/(?:아요|어요|해요|세요|네요|예요|이에요)$/u.test(t))endings.polite++;else if(/다$/u.test(t))endings.plain++;}
 const connectors=[...text.matchAll(/(?:^|\s)(그리고|그러나|따라서|또한|하지만|그러므로)(?=\s|[,，])/gu)].map(m=>m[1]);
 return {characters:[...text].length,nonspace:[...text.replace(/\s/gu,'')].length,words:words(text).length,sentences:sentences.length,paragraphs,average:sentences.length?Math.round(lengths.reduce((a,b)=>a+b,0)/sentences.length*10)/10:0,long,repeated,endings,mixedEndings:Object.values(endings).filter(n=>n>0).length>1,connectors:connectors.length};
}
