-- Create enrollments table for student-subject enrollment
-- This allows admins to enroll students in specific subjects
-- This determines which subjects students can see schedules and grades for

CREATE TABLE IF NOT EXISTS public.enrollments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL,
  subject_id uuid NOT NULL,
  enrolled_at timestamp without time zone NULL DEFAULT now(),
  CONSTRAINT enrollments_pkey PRIMARY KEY (id),
  CONSTRAINT enrollments_student_id_fkey FOREIGN KEY (student_id) 
    REFERENCES public.students (id) ON DELETE CASCADE,
  CONSTRAINT enrollments_subject_id_fkey FOREIGN KEY (subject_id) 
    REFERENCES public.subjects (id) ON DELETE CASCADE,
  CONSTRAINT enrollments_unique UNIQUE (student_id, subject_id)
) TABLESPACE pg_default;

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_enrollments_student_id ON public.enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_subject_id ON public.enrollments(subject_id);

-- Add comment
COMMENT ON TABLE public.enrollments IS 'Student enrollments in subjects';

