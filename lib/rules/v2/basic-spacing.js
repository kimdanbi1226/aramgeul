(()=>{"use strict";
// Baseline spacing rules. No dictionary download or inspection-mode dependency.
const subjects=["내가","네가","제가","누가"];
const pronouns=["니를","니가","니는","니한테","니에게","너를","나를","저를","우리를","너희를","저희를","그를","그녀를","당신을","이것을","그것을","저것을","누구를","무엇을","너에게","나에게","저에게","우리에게","당신에게","그에게","너한테","나한테","저한테"];
const adverbs=["왜","언제","어떻게","어디서","지금","정말","아까","방금"];
const terminal="왜|언제|어떻게|어디서|지금|뭐|무엇을|누구를|가야|해야|봤어|봤어요|했어|했어요|먹어|먹었어|좋아해|좋아해요|알아|몰라|가니|가냐|하는데|하는지|말해|말했어|만나|만났어";
const split="내[ \\t]+가|네[ \\t]+가|제[ \\t]+가|누[ \\t]+가";
const objects=pronouns.sort((a,b)=>b.length-a.length).join("|");
function collect(ctx){const edits=[];function scan(re,make,reason){for(const m of ctx.text.matchAll(re)){const start=m.index,end=start+m[0].length;if(ctx.wordChar(ctx.text[start-1])||ctx.wordChar(ctx.text[end])||ctx.protectedAt(start,end))continue;const replacement=make(m);if(replacement===m[0]||replacement.replace(/[ \t]/g,"")!==m[0].replace(/[ \t]/g,""))continue;edits.push({start,end,original:m[0],replacement,category:"spacing",reason,sourceId:"basic-spacing"})}}
// Explicit object + contracted subject; both attached and displaced whitespace.
scan(new RegExp("("+objects+")([ \\t]*)("+subjects.join("|")+"|"+split+")(?=[ \\t]+(?:"+terminal+")(?![가-힣])|[?!.,;:]|$)","gu"),m=>m[1]+" "+m[3].replace(/[ \t]/g,""),"목적어와 주어는 서로 띄어 쓰고, 대명사와 주격 조사는 붙여 씁니다.");
// Standalone subject fragments only when followed by a recognized grammatical continuation.
scan(new RegExp("("+split+")(?=[ \\t]+(?:"+terminal+")(?![가-힣])|[?!.,;:]|$)","gu"),m=>m[1].replace(/[ \t]/g,""),"대명사와 주격 조사는 붙여 씁니다.");
scan(new RegExp("("+adverbs.join("|")+")([ \\t]*)("+subjects.join("|")+"|"+split+")(?=[ \\t]+(?:"+terminal+")(?![가-힣])|[?!.,;:]|$)","gu"),m=>m[1]+" "+m[3].replace(/[ \t]/g,""),"부사와 주어는 띄어 쓰고, 대명사와 조사는 붙여 씁니다.");
// Nominal + particle followed by an independent interrogative/adverb.
const nominals=new Set([...pronouns,...subjects,"나는","너는","저는","우리는","그는","그녀는","누구는","너도","나도","저도","우리도","학생이","친구가","사람이","친구를","문서를","학교에","집에","학교에서","집에서","책을","밥을","물을"]);
const following=["어떻게","어디서","어디에","얼마나","언제","정말","지금","아까","방금","먼저","다시","빨리","왜"];
const nPattern=[...nominals].sort((a,b)=>b.length-a.length).join("|");
scan(new RegExp("("+nPattern+")("+following.join("|")+")","gu"),m=>m[1]+" "+m[2],"명사·대명사와 조사 뒤에 오는 독립된 부사는 띄어 씁니다.");
scan(new RegExp("("+following.join("|")+")("+nPattern+")","gu"),m=>m[1]+" "+m[2],"독립된 부사와 명사·대명사 및 조사 결합은 띄어 씁니다.");
// Restricted high-confidence adverb + predicate pairs; avoid splitting known compounds.
const predicates="그래요|그래|그랬어요|그랬어|갔어요|갔어|왔어요|왔어|먹었어요|먹었어|읽었어요|읽었어|만났어요|만났어|봤어요|봤어|했어요|했어|좋아해요|좋아해|모르겠어요|모르겠어|알겠어요|알겠어|가야|해야";
scan(new RegExp("(왜|언제|어떻게|오늘|어제|아까|방금|지금|정말|다시)("+predicates+")","gu"),m=>m[1]+" "+m[2],"독립된 부사와 용언은 띄어 씁니다.");
scan(new RegExp("("+nPattern+")("+predicates+")","gu"),m=>m[1]+" "+m[2],"조사가 결합된 명사·대명사와 뒤 용언을 띄어 씁니다.");
scan(new RegExp("("+objects+")([ \\t]*)("+subjects.join("|")+"|"+split+")([ \\t]*)("+following.join("|")+")","gu"),m=>m[1]+" "+m[3].replace(/[ \t]/g,"")+" "+m[5],"목적어, 주어 및 부사를 구분하고 대명사와 조사는 붙여 씁니다.");
return edits}
function colloquial(ctx,edits){const items=[];for(const m of ctx.text.matchAll(/니(?:를|가|는|한테|에게)(?=왜|언제|어떻게|어디서|지금|[ \t?!.,;:]|$)/gu)){const start=m.index,end=start+m[0].length;if(ctx.wordChar(ctx.text[start-1])||ctx.protectedAt(start,end)||edits.some(e=>start<e.end&&end>e.start))continue;const alternative=m[0]==="니가"?"네가":"너"+m[0].slice(1);items.push({start,end,text:m[0],alternative,category:"표준어 검토",reason:"일상적인 구어 표현입니다. 표준어 문장이 필요하면 제안된 표현을 사용하세요.",confidence:"review",sourceId:"basic-colloquial"})}return items}
globalThis.AramBasicSpacing={collect,colloquial};})();