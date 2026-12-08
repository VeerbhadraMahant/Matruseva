-- Superseded by update_patient_and_schedule (20261207000400/000700), which recomputes the schedule in the database.
drop function if exists public.update_patient_with_schedule(uuid, jsonb, jsonb, uuid[], jsonb);
