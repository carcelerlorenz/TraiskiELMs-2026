-- 071_rubrics.sql
-- Grading with a rubric (the panel's revision): the teacher picks a level for
-- each criterion and the score is their sum.
--   assignments.rubric       the rubric the teacher chose or wrote:
--                            { source, criteria: [{ name, description, points,
--                              levels: [{ points, description }] x4 }] }
--                            (Excellent, Proficient, Developing, Beginning).
--                            NULL = the pre-made one, read from the activity
--                            page's "How it is checked" or the description's
--                            "Scoring (N points): ..."; source "none" = no rubric.
--   submissions.rubric_scores the levels given, kept with each criterion's name
--                            and points so a later rubric change does not
--                            change a grade's breakdown:
--                            [{ name, max, level, points }]

ALTER TABLE assignments
  ADD COLUMN rubric JSON NULL AFTER submission_type;

ALTER TABLE submissions
  ADD COLUMN rubric_scores JSON NULL AFTER score;
