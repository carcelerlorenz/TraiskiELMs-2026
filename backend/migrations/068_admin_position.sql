-- 068_admin_position.sql
-- An administrator's position ("ICT Coordinator", "Principal"), shown in User
-- Management. Optional; only a new column, existing data is not changed.
-- Administrators no longer need a birthdate and sex (users.birthdate and
-- users.sex already allow NULL), but a personal Gmail instead.

ALTER TABLE user_profiles
  ADD COLUMN position VARCHAR(80) NULL AFTER employee_id;
