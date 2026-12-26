import { test } from "node:test";
import assert from "node:assert/strict";
import { match, Session } from "../recognition.ts";
import { library } from "../library.js";
import { languages } from "../languages.js";
const variants = [library[0][0], library[0][1], ...library[0][4].split("|")];
for (const [line, expected] of [
  ["Sübhânallah", 1],
  ["subhan Allah, süphanallah سبحان الله", 3],
  ["sübhanallah ".repeat(10), 10],
  ["elhamdülillah", 0],
  ["Sübhan", 0],
  ["Sübhanallahi ve bihamdihi", 0],
  ["سُبْحَانَ اللَّهِ", 1],
  ["ses yok", 0],
]) {
  test(line, () => {
    let n = 0;
    match(
      line,
      () => variants,
      () => ++n > 0,
    );
    assert.equal(n, expected);
  });
}
test("interims, duplicates and split finals", () => {
  const s = new Session();
  let n = 0;
  const result = (transcript, isFinal = true) => ({
    0: { transcript },
    isFinal,
  });
  const emit = (...list) =>
    s.consume(
      list,
      () => variants,
      () => ++n > 0,
    );
  emit(result("subhanallah", false));
  assert.equal(n, 0);
  const r = result("subhanallah subhanallah");
  emit(r);
  emit(r);
  assert.equal(n, 2);
  emit(r, result("subhan"), result("Allah"));
  assert.equal(n, 3);
});
test("sequence changes phrase in a single final", () => {
  let n = 0;
  match(
    "subhanallah alhamdulillah allahu akbar",
    () => [library[n][0]],
    () => ++n < 3,
  );
  assert.equal(n, 3);
});
test("55 locales", () => assert.equal(Object.keys(languages).length, 55));
