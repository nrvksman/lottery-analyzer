import {test,expect} from "vitest";import {readFileSync} from "node:fs";test("Thai entry",()=>expect(readFileSync("index.html","utf8")).toContain("lang=\"th\""))
import {parse,validate} from '../src/services/data'
test('reject incomplete rows',()=>expect(()=>validate([{}])).toThrow())
test('preserve strings',()=>expect(parse('number,idx\n007,1',true)[0]).toMatchObject({number:'007'}))
import {digits,sum} from '../src/models/frequency'
import {tests} from '../src/statistics'
import {simulate} from '../src/models/monte-carlo'
import {markov} from '../src/models/markov'
test('entropy',()=>expect(tests(digits).H).toBeCloseTo(Math.log2(10)))
test('normalized',()=>expect(sum(markov(digits))).toBeCloseTo(1))
test('seed',()=>expect(simulate(markov(digits),100,8)).toEqual(simulate(markov(digits),100,8)))
import {walk,defaults} from '../src/backtesting'
import {metrics} from '../src/metrics'
test('uniform tie handling',()=>{const m=metrics([{index:1,actual:9,p:digits.map(()=>.1)}],4);expect(m.topK).toBe(.4);expect(m.brier).toBeCloseTo(.9)})
test('future isolation',()=>{const x=Array(6).fill(digits).flat();const a=walk(x,x,defaults);x[48]=0;const b=walk(x,x,defaults);expect(a.validation).toEqual(b.validation);for(const k in a.test)expect(a.test[k][0].p).toEqual(b.test[k][0].p)})
import {logistic} from '../src/models/machine-learning'
test('softmax',()=>expect(sum(logistic(digits,1).p)).toBeCloseTo(1))
test('validation only',()=>{const x=Array(6).fill(digits).flat();const a=walk(x,x,defaults);x.fill(1,48);expect(a.ensemble).toEqual(walk(x,x,defaults).ensemble);expect(sum(a.next.Ensemble)).toBeCloseTo(1)})
