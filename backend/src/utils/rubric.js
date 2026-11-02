// An activity lesson page ends with its rubric: a heading such as "How your
// work is checked (20 points)", then either a table with a "Points" column or
// "term" blocks labelled like "Clarity (2 pts)". When the activity is linked
// to an assignment, the rubric must add up to the assignment's points, so the
// points are rescaled to match (keeping each criterion's share).

const rubricHeading = /checked/i;
const pointsLabel = /\((\d+) pts?\)$/;

// Splits `target` points in proportion to `values`, as whole numbers that add
// up exactly (largest remainder), giving every criterion at least 1 point.
export function apportion(values, target) {
    const total = values.reduce((sum, value) => sum + value, 0);
    if (!total || target < values.length) return values;
    const exact = values.map((value) => (value * target) / total);
    const result = exact.map((value) => Math.max(1, Math.floor(value)));
    let left = target - result.reduce((sum, value) => sum + value, 0);
    const order = exact
        .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
        .sort((a, b) => b.remainder - a.remainder);
    for (let i = 0; left > 0; i = (i + 1) % order.length, left -= 1) result[order[i].index] += 1;
    for (let i = result.length - 1; left < 0; i = (i - 1 + result.length) % result.length) {
        if (result[i] > 1) {
            result[i] -= 1;
            left += 1;
        }
    }
    return result;
}

// The rubric's heading index and its scored criteria in `blocks` (each with
// its points and a setter that writes new points into `blocks`).
function rubricItems(blocks) {
    const start = Array.isArray(blocks) ? blocks.findIndex((block) => block[0] === "h" && rubricHeading.test(block[1])) : -1;
    const items = [];
    if (start === -1) return { start, items };
    for (let i = start + 1; i < blocks.length && blocks[i][0] !== "h"; i += 1) {
        const [type, value] = blocks[i];
        if (type === "table") {
            const column = value.rows[0].indexOf("Points");
            if (column === -1) continue;
            value.rows.slice(1).forEach((row) => {
                if (/^\d+$/.test(row[column])) {
                    items.push({ points: Number(row[column]), set: (n) => { row[column] = String(n); } });
                }
            });
        } else if (type === "term" && pointsLabel.test(value)) {
            const block = blocks[i];
            items.push({
                points: Number(value.match(pointsLabel)[1]),
                set: (n) => { block[1] = value.replace(pointsLabel, `(${n} ${n === 1 ? "pt" : "pts"})`); }
            });
        }
    }
    return { start, items };
}

// The points a rubric adds up to, or null when the page has no rubric.
export function rubricTotal(body) {
    const { items } = rubricItems(body);
    return items.length ? items.reduce((sum, item) => sum + item.points, 0) : null;
}

// Returns { body, changed }; the body is a new array when changed.
export function scaleRubric(body, target) {
    if (!Array.isArray(body) || !Number.isInteger(target) || target <= 0) return { body, changed: false };
    const blocks = body.map((block) => structuredClone(block));
    const { start, items } = rubricItems(blocks);
    if (!items.length) return { body, changed: false };

    apportion(items.map((item) => item.points), target).forEach((points, index) => items[index].set(points));
    blocks[start][1] = `${blocks[start][1].replace(/\s*\(\d+ points?\)$/, "")} (${target} points)`;

    const changed = JSON.stringify(blocks) !== JSON.stringify(body);
    return { body: changed ? blocks : body, changed };
}

// Rescales the rubric of every activity linked to these assignments. `db` is a
// pool or connection. Returns how many lesson pages changed.
export async function syncActivityPoints(db, assignmentIds) {
    const ids = [].concat(assignmentIds).filter(Boolean);
    if (!ids.length) return 0;
    const [rows] = await db.query(
        `SELECT l.lesson_id, l.body, a.max_points
         FROM module_lessons l
         JOIN assignments a ON a.assignment_id = l.assignment_id
         WHERE l.kind = 'activity' AND l.assignment_id IN (?)`,
        [ids]
    );
    let changedCount = 0;
    for (const row of rows) {
        const { body, changed } = scaleRubric(row.body, Number(row.max_points));
        if (!changed) continue;
        await db.query("UPDATE module_lessons SET body = ? WHERE lesson_id = ?", [JSON.stringify(body), row.lesson_id]);
        changedCount += 1;
    }
    return changedCount;
}

// GRADING RUBRICS (assignments.rubric, migration 071). Every criterion has
// four levels, highest first; the teacher picks one per criterion and the
// score is the sum of the levels' points.
export const rubricLevelLabels = ["Excellent", "Proficient", "Developing", "Beginning"];
const levelShares = [1, 0.75, 0.5, 0.25];
const rubricSources = ["premade", "essay", "lab", "project", "reflection", "custom"];
const sum = (values) => values.reduce((total, value) => total + value, 0);

const defaultLevels = (points) => levelShares.map((share) => ({ points: Math.round(points * share), description: "" }));

// The criteria of an activity page's "How it is checked": table rows (name,
// Points, and an optional "Full marks if..." column) or "Clarity (2 pts)" terms.
function criteriaFromPage(body) {
    if (!Array.isArray(body)) return [];
    const start = body.findIndex((block) => block[0] === "h" && rubricHeading.test(block[1]));
    const criteria = [];
    if (start === -1) return criteria;
    for (let i = start + 1; i < body.length && body[i][0] !== "h"; i += 1) {
        const [type, value, text] = body[i];
        if (type === "table") {
            const [head, ...rows] = value.rows;
            const column = head.indexOf("Points");
            if (column === -1) continue;
            rows.forEach((row) => {
                if (!/^\d+$/.test(row[column])) return;
                const description = row.find((cell, index) => index !== 0 && index !== column);
                criteria.push({ name: String(row[0]).trim(), points: Number(row[column]), description: String(description ?? "").trim() });
            });
        } else if (type === "term" && pointsLabel.test(value)) {
            criteria.push({ name: value.replace(pointsLabel, "").trim(), points: Number(value.match(pointsLabel)[1]), description: String(text ?? "").trim() });
        }
    }
    return criteria;
}

// The pre-made assignments' scoring guide at the end of the description:
// "Scoring (20 points): Correct answers, 12; Clear work, 8." (or Pagmamarka ... puntos).
const scoringGuide = /(?:Scoring|Pagmamarka)\s*\(\d+\s+(?:points?|puntos)\):\s*(.+?)\s*$/is;
function criteriaFromDescription(description) {
    const match = String(description ?? "").match(scoringGuide);
    if (!match) return [];
    const parts = match[1].replace(/\.$/, "").split(/;\s*/).map((part) => part.match(/^(.+),\s*(\d+)$/s));
    return parts.every(Boolean)
        ? parts.map((part) => ({ name: part[1].trim(), points: Number(part[2]), description: "" }))
        : [];
}

// The rubric an assignment is graded with, or null for a score only. A
// stored one is the teacher's choice ({ source: "none" } = no rubric);
// otherwise the pre-made one, scaled to the assignment's points.
export function assignmentRubric(assignment, pageBody) {
    if (assignment.kind === "quiz") return null;
    const stored = typeof assignment.rubric === "string" ? JSON.parse(assignment.rubric) : assignment.rubric;
    if (stored) return stored.source === "none" ? null : stored;
    const fromPage = criteriaFromPage(pageBody);
    const criteria = fromPage.length ? fromPage : criteriaFromDescription(assignment.description);
    if (!criteria.length) return null;
    const points = apportion(criteria.map((criterion) => criterion.points), Number(assignment.max_points));
    return {
        source: "premade",
        criteria: criteria.map((criterion, index) => ({ ...criterion, points: points[index], levels: defaultLevels(points[index]) }))
    };
}

// Sets `rubric` on each assignment row (rows need assignment_id, description,
// max_points and rubric). `db` is a pool or connection.
export async function attachRubrics(db, assignments) {
    const ids = assignments.map((row) => row.assignment_id);
    const pages = new Map();
    if (ids.length) {
        const [rows] = await db.query(
            "SELECT assignment_id, body FROM module_lessons WHERE kind = 'activity' AND assignment_id IN (?)",
            [ids]
        );
        rows.forEach((row) => pages.set(row.assignment_id, row.body));
    }
    for (const row of assignments) row.rubric = assignmentRubric(row, pages.get(row.assignment_id));
    return assignments;
}

// A stored rubric following new assignment points (each level keeps its share).
export function rescaleRubric(rubric, target) {
    if (!rubric?.criteria?.length || sum(rubric.criteria.map((criterion) => criterion.points)) === target) return rubric;
    const points = apportion(rubric.criteria.map((criterion) => criterion.points), target);
    return {
        ...rubric,
        criteria: rubric.criteria.map((criterion, index) => ({
            ...criterion,
            points: points[index],
            levels: criterion.levels.map((level) => ({ ...level, points: Math.round((level.points * points[index]) / criterion.points) }))
        }))
    };
}

// The rubric sent with an assignment form: { value } to store (null = use the
// pre-made one), { keep: true } when none was sent, or { error }.
export function cleanRubric(input, maxPoints) {
    if (input === undefined) return { keep: true };
    if (input === null) return { value: null };
    if (input.source === "none") return { value: { source: "none", criteria: [] } };
    const raw = Array.isArray(input.criteria) ? input.criteria : [];
    if (!raw.length || raw.length > 10) return { error: "A rubric needs 1 to 10 criteria." };
    const criteria = [];
    for (const item of raw) {
        const name = String(item?.name ?? "").replace(/\s+/g, " ").trim();
        if (!name) return { error: "Every rubric criterion needs a name." };
        if (name.length > 150) return { error: "Rubric criterion name: maximum 150 characters." };
        const levels = Array.isArray(item.levels) ? item.levels : [];
        const points = levels.map((level) => Number(level?.points));
        if (points.length !== 4 || points.some((value) => !Number.isInteger(value) || value < 0) || points[0] < 1) {
            return { error: `“${name}”: give each of the four levels whole-number points (Excellent at least 1).` };
        }
        if (points.some((value, index) => index > 0 && value > points[index - 1])) {
            return { error: `“${name}”: a level cannot be worth more than the level above it.` };
        }
        criteria.push({
            name,
            description: String(item.description ?? "").trim().slice(0, 300),
            points: points[0],
            levels: levels.map((level, index) => ({ points: points[index], description: String(level.description ?? "").trim().slice(0, 300) }))
        });
    }
    const total = sum(criteria.map((criterion) => criterion.points));
    if (total !== maxPoints) return { error: `The rubric adds up to ${total} points, but the assignment is worth ${maxPoints}.` };
    return { value: { source: rubricSources.includes(input.source) ? input.source : "custom", criteria } };
}

// The level a criterion's points reach (by share of its points), for the
// breakdown's label: Excellent 90%+, Proficient 70%+, Developing 45%+, else Beginning.
export function levelForPoints(points, max) {
    const share = max ? points / max : 0;
    return rubricLevelLabels[share >= 0.9 ? 0 : share >= 0.7 ? 1 : share >= 0.45 ? 2 : 3];
}

// A total score split over the criteria by their points, in half points that
// add up exactly (largest remainder), none above its criterion's points.
export function splitScore(maxes, score) {
    const total = sum(maxes);
    const units = Math.round(score * 2);
    const exact = maxes.map((max) => (total ? (max * units) / total : 0));
    const result = exact.map((value) => Math.floor(value));
    let left = units - sum(result);
    const order = exact
        .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
        .sort((a, b) => b.remainder - a.remainder);
    for (const { index } of order) {
        if (left <= 0) break;
        if (result[index] < maxes[index] * 2) {
            result[index] += 1;
            left -= 1;
        }
    }
    return result.map((value) => value / 2);
}

// The grade's breakdown from the total score the teacher typed (0 to the
// rubric's total, in half points), split over the criteria by their points;
// null when the score does not fit.
export function rubricScores(rubric, score) {
    const maxes = rubric.criteria.map((criterion) => criterion.points);
    const value = score === "" || score === null ? NaN : Number(score);
    if (!Number.isFinite(value) || value < 0 || value > sum(maxes) || !Number.isInteger(value * 2)) return null;
    const values = splitScore(maxes, value);
    return rubric.criteria.map((criterion, index) => ({
        name: criterion.name,
        max: criterion.points,
        level: levelForPoints(values[index], criterion.points),
        points: values[index]
    }));
}
