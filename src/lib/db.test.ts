import { expect, test } from "vitest";
import { createDb } from "./db";

test("seeds a fresh database", () => {
  const db = createDb(":memory:");
  expect(db.prepare("SELECT * FROM agents").all()).toHaveLength(3);
  expect(db.prepare("SELECT * FROM requests").all()).toHaveLength(9);
});
