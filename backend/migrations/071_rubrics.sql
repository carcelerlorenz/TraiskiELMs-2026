-- 071_rubrics.sql
-- Grading with a rubric (the panel's revision): guided by the rubric table,
-- the teacher types the score, and it is split over the criteria by their points.
--   assignments.rubric       the rubric the teacher chose or wrote:
--                            { source, criteria: [{ name, description, points,
--                              levels: [{ points, description }] x4 }] }
--                            (Excellent, Proficient, Developing, Beginning).
--                            NULL = the pre-made one, read from the activity
--                            page's "How it is checked" or the description's
--                            "Scoring (N points): ..."; source "none" = no rubric.
--   submissions.rubric_scores the points given (and the level they reach), kept with each criterion's name
--                            and points so a later rubric change does not
--                            change a grade's breakdown:
--                            [{ name, max, level, points }]

ALTER TABLE assignments
  ADD COLUMN rubric JSON NULL AFTER submission_type;

ALTER TABLE submissions
  ADD COLUMN rubric_scores JSON NULL AFTER score;
