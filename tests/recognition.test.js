import { test } from "node:test";
import assert from "node:assert/strict";
import { match } from "../recognition.ts";
import { categories, library } from "../library.js";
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
test("hundredfold dhikrs and names match their Arabic and Turkish forms once", () => {
  assert.equal(categories.hundred.length, 13);
  for (const i of [...categories.hundred, ...categories.namesOfAllah, 34]) {
    const [latin, arabic, , , extra] = library[i];
    const forms = [
      latin,
      arabic,
      ...extra.split("|"),
      languages.tr.names[i],
    ].filter(Boolean);
    for (const line of forms) {
      let n = 0;
      match(
        line,
        () => forms,
        () => ++n > 0,
      );
      assert.equal(n, 1, line);
    }
  }
});
