import assert from 'node:assert/strict';
import {evaluate} from './quality-metrics.mjs';
const a={start:0,end:2,replacement:'며칠'},b={start:3,end:4,replacement:'가'};
const r=evaluate([{id:'a',gold:[a],predicted:[a,b],acceptedOutputs:['며칠'],revised:'며칠',elapsedMs:10},{id:'b',gold:[b],predicted:[],acceptedOutputs:['가'],revised:'나',elapsedMs:20},{id:'c',gold:[],predicted:[],acceptedOutputs:['정상'],revised:'정상',elapsedMs:30}]);
assert.equal(r.tp,1);assert.equal(r.fp,1);assert.equal(r.fn,1);assert.equal(r.precision,.5);assert.equal(r.recall,.5);assert.equal(r.f1,.5);assert.equal(r.exactMatch,2/3);assert.equal(r.cleanPreservation,1);assert.equal(r.latency.p95,30);
console.log('Metrics unit test passed');
