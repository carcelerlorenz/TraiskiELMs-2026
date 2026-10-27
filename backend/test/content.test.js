// Checks the blocked-words filter, rubric points and lesson kinds.
// Run with: npm test (no database needed).
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildMatcher, buildNearMisses, containsBlocked, maskWith } from "../src/utils/profanity.js";
import { builtInBlockedWords } from "../src/utils/blockedWordList.js";
import { rubricTotal, scaleRubric } from "../src/utils/rubric.js";
import { lessonKind } from "../src/utils/lessons.js";
import { currentGradingPeriod, gradingPeriods } from "../src/utils/gradingPeriods.js";

const matcher = buildMatcher([{ word: "stupid", language: "English" }]);

test("a blocked word is masked, keeping the rest of the text", () => {
    assert.deepEqual(maskWith(matcher, "you are stupid!"), { text: "you are ******!", filtered: true });
});

test("common tricks to dodge the filter are still caught", () => {
    assert.equal(maskWith(matcher, "STUPID").filtered, true);
    assert.equal(maskWith(matcher, "stuuupid").filtered, true);
    assert.equal(maskWith(matcher, "s.t.u.p.i.d").filtered, true);
    assert.equal(maskWith(matcher, "5tupid").filtered, true);
    assert.equal(maskWith(matcher, "stupidest").filtered, false);
});

test("clean text is left exactly as written", () => {
    assert.deepEqual(maskWith(matcher, "Great answer, thank you."), { text: "Great answer, thank you.", filtered: false });
});

test("long Filipino words are caught with other vowels; short ones stay exact", () => {
    const filipino = buildMatcher([
        { word: "putangina*", language: "Filipino" },
        { word: "tangina*", language: "Filipino" },
        { word: "bilatan", language: "Bisaya" },
    ]);
    assert.equal(maskWith(filipino, "Putangena, ang hirap!").filtered, true);
    assert.equal(maskWith(filipino, "potangena").filtered, true);
    assert.equal(maskWith(filipino, "putanginamo").filtered, true);
    assert.equal(maskWith(filipino, "Tinginan mo ang sagot.").filtered, false);
    assert.equal(maskWith(filipino, "Balatan ang saging.").filtered, false);
});

// The built-in list (utils/blockedWordList.js): new text with one of these is refused.
const builtInRows = Object.entries(builtInBlockedWords).flatMap(([language, words]) => words.map((word) => ({ word, language })));
const builtIn = buildMatcher(builtInRows);
const nearMisses = buildNearMisses(builtInRows);
const blocked = (text) => containsBlocked(builtIn, nearMisses, text);

test("the reported examples are blocked", () => {
    assert.equal(blocked("n1gg3r"), true); // a slur with numbers for letters
    assert.equal(blocked("tangnea mo"), true);
    assert.equal(blocked("putangena ka"), true);
    assert.equal(blocked("p.u.t.a"), true);
    assert.equal(blocked("putaaaa"), true);
    assert.equal(blocked("tang ina mo"), true);
    assert.equal(blocked("tarantadoo"), true); // one letter off
});

test("normal sentences are not blocked", () => {
    for (const text of [
        "Masarap ang putahe ngayon.",
        "Salamat sa pakikipagtulungan ninyo.",
        "Tanda ko pa ang sagot.",
        "Tanghali na, kain na tayo.",
        "Ang tangkad niya!",
        "Tanggap ko ang puna.",
        "The bigger picture of the class assessment.",
        "A maggot is a fly larva.",
        "Kind regards, Juan",
    ]) {
        assert.equal(blocked(text), false, text);
    }
});

test("an empty blocked-words list filters nothing", () => {
    assert.equal(buildMatcher([]), null);
    assert.deepEqual(maskWith(null, "anything"), { text: "anything", filtered: false });
});

const rubricPage = [
    ["p", "Write a short essay."],
    ["h", "How your work is checked (10 points)"],
    ["table", { rows: [["Criterion", "Points"], ["Content", "6"], ["Grammar", "4"]] }],
];

test("rubricTotal adds up the rubric's points", () => {
    assert.equal(rubricTotal(rubricPage), 10);
    assert.equal(rubricTotal([["p", "No rubric here."]]), null);
});

test("scaleRubric rescales points to the assignment's total, keeping shares", () => {
    const { body, changed } = scaleRubric(rubricPage, 20);
    assert.equal(changed, true);
    assert.equal(rubricTotal(body), 20);
    assert.deepEqual(body[2][1].rows.slice(1), [["Content", "12"], ["Grammar", "8"]]);
    assert.equal(body[1][1], "How your work is checked (20 points)");
});

test("scaleRubric does not modify the original page", () => {
    scaleRubric(rubricPage, 50);
    assert.equal(rubricTotal(rubricPage), 10);
});

test("scaleRubric totals stay exact when points do not divide evenly", () => {
    assert.equal(rubricTotal(scaleRubric(rubricPage, 7).body), 7);
});

test("lesson kind comes from the lesson title", () => {
    assert.equal(lessonKind("Knowledge Check 1"), "quiz");
    assert.equal(lessonKind("Quiz: Functions"), "quiz");
    assert.equal(lessonKind("Activity 2: Interview"), "activity");
    assert.equal(lessonKind("Introduction to Functions"), "reading");
});

test("grading periods are the three quarters, in order", () => {
    assert.deepEqual(gradingPeriods, ["1st Quarter", "2nd Quarter", "3rd Quarter"]);
    // No dates set: the 1st Quarter.
    assert.equal(currentGradingPeriod("2026-10-27"), "1st Quarter");
});
