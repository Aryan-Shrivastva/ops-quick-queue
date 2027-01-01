import {expect, test} from 'vitest';
import {requestSchema} from "./validation";

const valid = { title: "Fix login", priority: 2, skill: "api", effortPoints: 2 };

test("accepts a valid request", () => {
    expect(requestSchema.safeParse(valid).success).toBe(true);
});

test.each([
    {title:"  ab "},
    {priority: 4},
    {skill:"design"},
    {effortPoints: 1.5},
    {assignAgentId:"A1"},
])("reject %o", (bad)=>{
    expect(requestSchema.safeParse({...valid, ...bad}).success).toBe(false);
});

test("effort limit is 5", () => {
  expect(requestSchema.safeParse({ ...valid, effortPoints: 5 }).success).toBe(true);
  expect(requestSchema.safeParse({ ...valid, effortPoints: 6 }).success).toBe(false);
});