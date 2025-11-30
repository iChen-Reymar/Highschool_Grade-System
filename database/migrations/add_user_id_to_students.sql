-- Database Modifications for Grade Management System
-- This file contains SQL modifications to properly link students with user accounts
-- This enables regular users to view only their own grades

-- ============================================
-- Step 1: Add user_id column to students table
-- ============================================
ALTER TABLE public.students
ADD COLUMN IF NOT EXISTS user_id uuid NULL;

-- ============================================
-- Step 2: Add foreign key constraint linking to auth.users
-- ============================================
ALTER TABLE public.students
DROP CONSTRAINT IF EXISTS students_user_id_fkey;

ALTER TABLE public.students
ADD CONSTRAINT students_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;

-- ============================================
-- Step 3: Create index for better query performance
-- ============================================
CREATE INDEX IF NOT EXISTS idx_students_user_id ON public.students(user_id);

-- ============================================
-- NOTES:
-- ============================================
-- 1. After running this migration, update the Grades.jsx component to use:
--    .eq("user_id", user.id) for filtering user-specific grades
-- 2. Ensure proper RLS (Row Level Security) policies are set up in Supabase
--    to prevent users from accessing other students' data
-- 3. To link existing students to users, you can run:
--    UPDATE public.students s
--    SET user_id = (
--      SELECT u.id 
--      FROM auth.users u
--      INNER JOIN public.user_profiles up ON u.id = up.user_id
--      WHERE up.email = s.email  -- or use another matching strategy
--    )
--    WHERE EXISTS (
--      SELECT 1 
--      FROM auth.users u
--      INNER JOIN public.user_profiles up ON u.id = up.user_id
--      WHERE up.email = s.email
--    );

