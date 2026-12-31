import {test,expect} from "vitest";import {readFileSync} from "node:fs";test("Thai entry",()=>expect(readFileSync("index.html","utf8")).toContain("lang=\"th\""))
import {parse,validate} from '../src/services/data'
test('reject incomplete rows',()=>expect(()=>validate([{}])).toThrow())
test('preserve strings',()=>expect(parse('number,idx\n007,1',true)[0]).toMatchObject({number:'007'}))
