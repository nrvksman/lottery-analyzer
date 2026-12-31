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
