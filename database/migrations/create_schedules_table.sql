-- Create schedules table for class schedules
-- This allows admins to set class schedules and students to view them

CREATE TABLE IF NOT EXISTS public.schedules (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL,
  day_of_week text NOT NULL, -- Monday, Tuesday, Wednesday, etc.
  start_time time NOT NULL,
  end_time time NOT NULL,
  room text NULL,
  instructor text NULL,
  created_at timestamp without time zone NULL DEFAULT now(),
  updated_at timestamp without time zone NULL DEFAULT now(),
  CONSTRAINT schedules_pkey PRIMARY KEY (id),
  CONSTRAINT schedules_subject_id_fkey FOREIGN KEY (subject_id) 
    REFERENCES public.subjects (id) ON DELETE CASCADE
) TABLESPACE pg_default;

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_schedules_subject_id ON public.schedules(subject_id);
CREATE INDEX IF NOT EXISTS idx_schedules_day_of_week ON public.schedules(day_of_week);

-- Add comment
COMMENT ON TABLE public.schedules IS 'Class schedules for subjects';

