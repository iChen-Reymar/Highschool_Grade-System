// src/pages/TeacherDashboard.jsx
import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [mySubjects, setMySubjects] = useState([]);
  const [myStudents, setMyStudents] = useState([]);
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalSubjects: 0,
    totalSchedules: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  async function checkAuth() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      navigate("/login");
      return;
    }

    setUser(user);

    // Get user profile
    const { data: profile } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("user_id", user.id)
      .single();

    setProfile(profile);

    // Check if user is teacher
    if (profile?.role !== "teacher") {
      if (profile?.role === "admin") {
        navigate("/admin");
      } else {
        navigate("/dashboard");
      }
      return;
    }

    if (profile) {
      await fetchTeacherData(profile.full_name);
    }
    setLoading(false);
  }

  async function fetchTeacherData(teacherName) {
    // Get subjects assigned to this teacher
    const { data: teacherSubjects, error: subError } = await supabase
      .from("subjects")
      .select("*")
      .eq("instructor", teacherName)
      .order("subject_name");

    if (!subError && teacherSubjects) {
      setMySubjects(teacherSubjects);
      setStats(prev => ({ ...prev, totalSubjects: teacherSubjects.length }));

      // Get students enrolled in these subjects
      if (teacherSubjects.length > 0) {
        const subjectIds = teacherSubjects.map(s => s.id);
        
        const { data: enrollments } = await supabase
          .from("enrollments")
          .select("student_id")
          .in("subject_id", subjectIds);

        if (enrollments) {
          const uniqueStudentIds = [...new Set(enrollments.map(e => e.student_id))];
          
          const { data: studentsData } = await supabase
            .from("students")
            .select("*")
            .in("id", uniqueStudentIds);

          if (studentsData) {
            setMyStudents(studentsData);
            setStats(prev => ({ ...prev, totalStudents: studentsData.length }));
          }
        }

        // Get schedules count
        const { data: schedulesData } = await supabase
          .from("schedules")
          .select("id")
          .in("subject_id", subjectIds);

        if (schedulesData) {
          setStats(prev => ({ ...prev, totalSchedules: schedulesData.length }));
        }
      }
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    navigate("/login");
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-orange-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-1">
                🎓 Teacher Dashboard
              </h1>
              <p className="text-gray-600 text-sm">
                Welcome, {profile?.full_name || user?.email}
              </p>
            </div>
            <div className="flex gap-3">
              <Link
                to="/profile"
                className="px-5 py-2.5 bg-orange-600 text-white font-semibold rounded-lg hover:bg-orange-700 active:bg-orange-800 transition-all"
              >
                👤 Profile
              </Link>
              <button
                onClick={handleLogout}
                className="px-5 py-2.5 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 active:bg-red-800 transition-all"
              >
                🚪 Logout
              </button>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium mb-1">My Subjects</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalSubjects}</p>
              </div>
              <div className="w-14 h-14 bg-green-100 rounded-lg flex items-center justify-center text-3xl">
                📚
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium mb-1">My Students</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalStudents}</p>
              </div>
              <div className="w-14 h-14 bg-blue-100 rounded-lg flex items-center justify-center text-3xl">
                👥
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium mb-1">Class Schedules</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalSchedules}</p>
              </div>
              <div className="w-14 h-14 bg-orange-100 rounded-lg flex items-center justify-center text-3xl">
                📅
              </div>
            </div>
          </div>
        </div>

        {/* Quick Access Navigation */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
          <Link
            to="/students"
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-all"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center text-2xl">
                👥
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Students</h3>
                <p className="text-sm text-gray-600">Manage your students</p>
              </div>
            </div>
          </Link>

          <Link
            to="/subjects"
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-all"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-600 rounded-lg flex items-center justify-center text-2xl">
                📚
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Subjects</h3>
                <p className="text-sm text-gray-600">Manage your subjects</p>
              </div>
            </div>
          </Link>

          <Link
            to="/schedules"
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-all"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-orange-600 rounded-lg flex items-center justify-center text-2xl">
                📅
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Schedules</h3>
                <p className="text-sm text-gray-600">Manage class schedules</p>
              </div>
            </div>
          </Link>

          <Link
            to="/grades"
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-all"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-cyan-600 rounded-lg flex items-center justify-center text-2xl">
                📊
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Grades</h3>
                <p className="text-sm text-gray-600">Manage student grades</p>
              </div>
            </div>
          </Link>
        </div>

        {/* My Subjects Section */}
        {mySubjects.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <span className="text-2xl">📚</span>
              My Subjects
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {mySubjects.map((subject) => (
                <div
                  key={subject.id}
                  className="bg-gradient-to-br from-green-50 to-blue-50 rounded-lg p-4 border border-gray-200"
                >
                  <div className="flex items-start justify-between mb-2">
                    <span className="px-2 py-1 bg-green-600 text-white rounded text-xs font-semibold">
                      {subject.subject_code}
                    </span>
                  </div>
                  <h4 className="font-bold text-gray-900 mb-2">{subject.subject_name}</h4>
                  <p className="text-sm text-gray-600">
                    <span className="font-semibold">Instructor:</span> {subject.instructor || "You"}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Info Card */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <div className="flex items-start gap-3">
            <div className="text-2xl">ℹ️</div>
            <div>
              <h3 className="text-lg font-semibold text-blue-900 mb-1">
                Teacher Account
              </h3>
              <p className="text-blue-800 text-sm">
                As a teacher, you can manage students, subjects, schedules, and grades for your assigned classes.
                Your subjects are determined by the instructor field in the subject records.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

