-- 051_grading_period_default.sql
-- Migration 009 made 'Prelim' the default grading period of modules and
-- assignments. SRTVHS uses quarters (050), so a row saved without a period
-- goes to the 1st Quarter instead. No rows change.

ALTER TABLE modules ALTER COLUMN grading_period SET DEFAULT '1st Quarter';
ALTER TABLE assignments ALTER COLUMN grading_period SET DEFAULT '1st Quarter';
