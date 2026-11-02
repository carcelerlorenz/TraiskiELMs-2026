// Quiz assignments (assignments.quiz, migration 073): the questions the
// teacher wrote, checked by the server when the student submits.
//   choice     { type, text, choices: [..], answer: index, points }
//   truefalse  { type, text, answer: true | false, points }
//   blank      { type, text (with ___ where the answer goes), answers: [accepted], points }
//   match      { type, text, pairs: [{ item, answer }], points } — the student
//              drags each answer into the box beside its item; each correct
//              pair earns its share of the points.

export const quizTypes = ["choice", "truefalse", "blank", "match"];
const maxQuestions = 50;

const clean = (value, max) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
// Fill-in-the-blank answers match ignoring case, spaces and a final period.
const normalize = (value) => String(value ?? "").toLowerCase().replace(/\s+/g, " ").trim().replace(/\.$/, "");
const round2 = (value) => Math.round(value * 100) / 100;

// The questions sent with an assignment form: { questions, total } or { error }.
export function cleanQuiz(input) {
    const raw = Array.isArray(input) ? input : [];
    if (!raw.length) return { error: "Add at least one question." };
    if (raw.length > maxQuestions) return { error: `A quiz can have at most ${maxQuestions} questions.` };
    const questions = [];
    for (const [index, item] of raw.entries()) {
        const label = `Question ${index + 1}`;
        const type = item?.type;
        if (!quizTypes.includes(type)) return { error: `${label}: choose its type.` };
        const text = clean(item.text, 1000);
        const points = Number(item.points);
        if (!Number.isInteger(points) || points < 1 || points > 50) return { error: `${label}: points must be 1 to 50.` };

        if (type === "choice") {
            if (!text) return { error: `${label}: write the question.` };
            const choices = (Array.isArray(item.choices) ? item.choices : []).map((choice) => clean(choice, 300));
            if (choices.length < 2 || choices.length > 6 || choices.some((choice) => !choice)) {
                return { error: `${label}: give 2 to 6 choices, none empty.` };
            }
            if (new Set(choices.map(normalize)).size !== choices.length) return { error: `${label}: two choices are the same.` };
            const answer = Number(item.answer);
            if (!Number.isInteger(answer) || answer < 0 || answer >= choices.length) return { error: `${label}: mark the correct choice.` };
            questions.push({ type, text, choices, answer, points });
        } else if (type === "truefalse") {
            if (!text) return { error: `${label}: write the statement.` };
            if (typeof item.answer !== "boolean") return { error: `${label}: mark it True or False.` };
            questions.push({ type, text, answer: item.answer, points });
        } else if (type === "blank") {
            if (!text) return { error: `${label}: write the sentence, with ___ where the answer goes.` };
            const answers = [...new Set((Array.isArray(item.answers) ? item.answers : []).map((answer) => clean(answer, 150)).filter(Boolean))];
            if (!answers.length || answers.length > 5) return { error: `${label}: give the correct answer (up to 5 accepted spellings).` };
            questions.push({ type, text, answers, points });
        } else {
            const pairs = (Array.isArray(item.pairs) ? item.pairs : []).map((pair) => ({ item: clean(pair?.item, 200), answer: clean(pair?.answer, 200) }));
            if (pairs.length < 2 || pairs.length > 8 || pairs.some((pair) => !pair.item || !pair.answer)) {
                return { error: `${label}: give 2 to 8 pairs, each with an item and its answer.` };
            }
            if (new Set(pairs.map((pair) => normalize(pair.answer))).size !== pairs.length) {
                return { error: `${label}: every answer to drag must be different.` };
            }
            questions.push({ type, text: text || "Drag each answer into the box beside its match.", pairs, points });
        }
    }
    return { questions, total: questions.reduce((sum, question) => sum + question.points, 0) };
}

// The same order every time for one assignment (so a reload does not
// reshuffle), but not the order the teacher typed.
function shuffled(values, seed) {
    const result = [...values];
    let state = (Number(seed) * 9301 + 49297) % 233280 || 1;
    for (let i = result.length - 1; i > 0; i -= 1) {
        state = (state * 9301 + 49297) % 233280;
        const j = Math.floor((state / 233280) * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

// What a student sees before submitting: no answers. A match question lists
// its items and, separately, the answers to drag in shuffled order.
export function quizForStudent(questions, seed) {
    return (questions ?? []).map((question, index) => {
        const base = { type: question.type, text: question.text, points: question.points };
        if (question.type === "choice") return { ...base, choices: question.choices };
        if (question.type === "match") {
            return {
                ...base,
                items: question.pairs.map((pair) => pair.item),
                bank: shuffled(question.pairs.map((pair) => pair.answer), Number(seed) + index)
            };
        }
        return base;
    });
}

// The correct answer of each question, in the form the student answers.
export function quizAnswerKey(questions) {
    return (questions ?? []).map((question) => {
        if (question.type === "blank") return question.answers[0];
        if (question.type === "match") return question.pairs.map((pair) => pair.answer);
        return question.answer;
    });
}

// Checks a student's answers (one per question: a choice index, true/false,
// the typed text, or for match the answer placed beside each item).
// Returns { score, results: [{ answer, earned }] }.
export function scoreQuiz(questions, answers) {
    const given = Array.isArray(answers) ? answers : [];
    const results = questions.map((question, index) => {
        const answer = given[index] ?? null;
        let earned = 0;
        if (question.type === "choice") {
            earned = Number(answer) === question.answer && answer !== null && answer !== "" ? question.points : 0;
        } else if (question.type === "truefalse") {
            earned = answer === question.answer ? question.points : 0;
        } else if (question.type === "blank") {
            earned = question.answers.some((accepted) => normalize(accepted) === normalize(answer)) && normalize(answer) ? question.points : 0;
        } else {
            const placed = Array.isArray(answer) ? answer : [];
            const right = question.pairs.filter((pair, pairIndex) => normalize(placed[pairIndex]) === normalize(pair.answer)).length;
            earned = round2((question.points * right) / question.pairs.length);
        }
        return { answer, earned };
    });
    return { score: round2(results.reduce((sum, result) => sum + result.earned, 0)), results };
}

// A term's meaning, short: "guides behavior, e.g. a teacher ..." → "Guides behavior".
function shortMeaning(text) {
    const meaning = String(text).split(/[,;]\s*(?:e\.g\.|halimbawa|for example)/i)[0].trim().replace(/[.:;]+$/, "");
    return meaning.charAt(0).toUpperCase() + meaning.slice(1);
}

// Spellings accepted for a term: "Regulation / control" → the whole and each
// part; "Interpersonal (dyad)" → the whole, "Interpersonal" and "dyad".
function termSpellings(term) {
    const parts = [term, term.replace(/\s*\(.*?\)\s*/g, " "), ...term.split(/\s*[/(),]\s*/)]
        .map((part) => part.trim())
        .filter((part) => part.length > 1);
    return [...new Set(parts)].slice(0, 5);
}

// A ready-made quiz for a module, so the teacher only checks and edits it:
// the knowledge-check questions (multiple choice), and from the lesson
// guides' terms a drag-and-drop matching, fill-in-the-blank and true-or-false
// questions. Each question says which lesson page it came from.
export async function moduleQuestionBank(db, moduleId) {
    const [rows] = await db.query(
        `SELECT title, kind, quiz, body FROM module_lessons
         WHERE module_id = ? AND kind IN ('quiz', 'reading') ORDER BY position`,
        [moduleId]
    );
    const choice = rows
        .filter((row) => row.kind === "quiz")
        .flatMap((row) =>
            (Array.isArray(row.quiz) ? row.quiz : [])
                .filter((item) => Array.isArray(item.choices) && Number.isInteger(item.answer))
                .map((item) => ({ type: "choice", text: item.question, choices: item.choices, answer: item.answer, points: 1, from: row.title }))
        );

    // Terms and meanings from the reading pages (not rubric lines like "Clarity (2 pts)").
    const seen = new Set();
    const terms = rows
        .filter((row) => row.kind === "reading" && Array.isArray(row.body))
        .flatMap((row) =>
            row.body
                .filter((block) => block[0] === "term" && block[2] && !/\(\d+ pts?\)$/.test(block[1]))
                .map((block) => ({ term: clean(block[1], 150), meaning: shortMeaning(clean(block[2], 300)), from: row.title }))
        )
        .filter((item) => item.term && item.meaning.length > 3 && !seen.has(normalize(item.term)) && seen.add(normalize(item.term)));

    // Each term is used by one question only, so no question gives away
    // another's answer: 3 to 5 in the matching, then up to 2 fill in the
    // blank, then up to 2 true or false.
    const made = [];
    if (terms.length >= 3) {
        const matchCount = Math.min(5, Math.max(3, terms.length - 4));
        const matching = terms.slice(0, matchCount);
        const blanks = terms.slice(matchCount, matchCount + 2);
        const statements = terms.slice(matchCount + 2, matchCount + 4);
        made.push({
            type: "match",
            text: "Drag each meaning into the box beside its term.",
            pairs: matching.map((item) => ({ item: item.term, answer: item.meaning.slice(0, 200) })),
            points: matching.length,
            from: matching[0].from
        });
        blanks.forEach((item) => {
            made.push({ type: "blank", text: `${item.meaning}. This is called ___.`, answers: termSpellings(item.term), points: 1, from: item.from });
        });
        statements.forEach((item, index) => {
            // The second statement gives the term the meaning of the first: False.
            const isTrue = index === 0;
            const meaning = isTrue ? item.meaning : statements[0].meaning;
            made.push({
                type: "truefalse",
                text: `“${item.term}” means: ${meaning.replace(/\.$/, "")}.`,
                answer: isTrue,
                points: 1,
                from: item.from
            });
        });
    }
    return [...choice, ...made];
}
