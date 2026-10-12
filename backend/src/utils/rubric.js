// An activity lesson page ends with its rubric: a heading such as "How your
// work is checked (20 points)", then either a table with a "Points" column or
// "term" blocks labelled like "Clarity (2 pts)". When the activity is linked
// to an assignment, the rubric must add up to the assignment's points, so the
// points are rescaled to match (keeping each criterion's share).

const rubricHeading = /checked/i;
const pointsLabel = /\((\d+) pts?\)$/;

// Splits `target` points in proportion to `values`, as whole numbers that add
// up exactly (largest remainder), giving every criterion at least 1 point.
function apportion(values, target) {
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
