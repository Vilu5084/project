const test = require("node:test");
const assert = require("node:assert/strict");
const { analyzeText } = require("../public/style-analysis.js");

test("asks for more text when the sample is too short", () => {
  const result = analyzeText("In conclusion, this is a brief sample.");
  assert.equal(result.enoughText, false);
  assert.equal(result.paragraphs[0].matches.length, 1);
});

test("highlights English and Korean formulaic phrases", () => {
  const text = "This project is useful. Furthermore, it is important to note the results. 결론적으로 중요한 점은 꾸준히 확인하는 것입니다. We can learn from the outcome.";
  const result = analyzeText(text);
  assert.equal(result.enoughText, true);
  assert.equal(result.paragraphs[0].matches.length, 4);
  assert.ok(result.score > 0);
});

test("does not match English phrases inside longer words", () => {
  const result = analyzeText("The word robustly should not match a phrase. " + "A plain sentence continues here. ".repeat(3));
  assert.equal(result.paragraphs[0].matches.length, 0);
});

test("reports repeated sentence openings and similar lengths", () => {
  const text = [
    "Students explore the topic each day.",
    "Students discuss their ideas in class.",
    "Students prepare their notes at home.",
    "Students review the project each week.",
    "Students share the results with others.",
  ].join(" ");
  const result = analyzeText(text);
  assert.equal(result.enoughText, true);
  assert.ok(result.signals.some((signal) => signal.includes("begin with “students”")));
  assert.ok(result.signals.some((signal) => signal.includes("lengths are unusually similar")));
  assert.ok(result.score >= 40);
});

test("returns no style signals for a neutral short-paragraph sample", () => {
  const result = analyzeText("I wrote notes after class on Monday. Then I changed the ending before anyone read it. One part still needs work, so I will revise it tomorrow. The last paragraph feels clear to me.");
  assert.equal(result.enoughText, true);
  assert.equal(result.score, 0);
  assert.deepEqual(result.signals, []);
});
