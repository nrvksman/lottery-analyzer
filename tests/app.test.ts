import {test,expect} from "vitest";import {readFileSync} from "node:fs";test("Thai entry",()=>expect(readFileSync("index.html","utf8")).toContain("lang=\"th\""))
