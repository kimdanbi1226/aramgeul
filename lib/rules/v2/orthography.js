(()=>{"use strict";const nounRules=new Set(["역활","몇일","갯수","댓가","눈꼽","귀뜸","설레임","곱배기","뒤치닥거리","쌍동이","개구장이"]);

function collect(ctx,rules){const {text,occurrences}=ctx;const candidates=[];for(const r of rules)occurrences(r.from,(start,end)=>candidates.push({start,end,original:text.slice(start,end),replacement:r.to,reason:r.reason,category:r.category,sourceId:r.sourceId||null}),nounRules.has(r.from));
return candidates;}globalThis.AramV2Orthography={collect};})();