// A lesson's kind from its title, for lessons a teacher types in by name.
export function lessonKind(title) {
    if (/knowledge check|quiz/i.test(title)) return "quiz";
    if (/activity/i.test(title)) return "activity";
    return "reading";
}

// Module quiz pages (kind 'quiz', the old knowledge checks) are no longer
// shown to anyone: quizzes are given from New assignment. They are kept as
// the question bank a new quiz starts from (utils/quiz.js moduleQuestionBank).
// For a lesson row `l` in SQL:
export const shownLesson = "l.kind <> 'quiz'";

// Makes a module's lesson rows (module_lessons) match the list of titles a
// teacher saved, keeping each lesson's content and student progress:
// unchanged titles keep their row, a renamed lesson reuses a leftover row of
// the same kind, new titles get new rows, and rows no longer listed are
// removed. `db` is a connection (inside the caller's transaction) or the pool.
export async function syncLessonRows(db, moduleId, titles) {
    const [rows] = await db.query(
        "SELECT lesson_id, title, kind FROM module_lessons WHERE module_id = ? ORDER BY position, lesson_id",
        [moduleId]
    );
    const leftover = [...rows];
    const take = (match) => {
        const index = leftover.findIndex(match);
        return index === -1 ? null : leftover.splice(index, 1)[0];
    };
    const planned = titles.map((title) => ({ title, row: take((row) => row.title === title) }));
    for (const item of planned) {
        if (!item.row) item.row = take((row) => row.kind === lessonKind(item.title));
    }

    for (const [index, { title, row }] of planned.entries()) {
        if (row) {
            await db.query("UPDATE module_lessons SET title = ?, position = ? WHERE lesson_id = ?", [title, index + 1, row.lesson_id]);
        } else {
            await db.query(
                "INSERT INTO module_lessons (module_id, position, title, kind) VALUES (?, ?, ?, ?)",
                [moduleId, index + 1, title, lessonKind(title)]
            );
        }
    }
    if (leftover.length) {
        await db.query("DELETE FROM module_lessons WHERE lesson_id IN (?)", [leftover.map((row) => row.lesson_id)]);
    }
}
