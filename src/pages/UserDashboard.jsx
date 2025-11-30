// src/pages/UserDashboard.jsx
import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

export default function UserDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [student, setStudent] = useState(null);
  const [myGrades, setMyGrades] = useState([]);
  const [mySubjects, setMySubjects] = useState([]);
  const [mySchedules, setMySchedules] = useState([]);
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

    // Check if user is admin (shouldn't be here, but just in case)
    if (profile?.role === "admin") {
      navigate("/admin");
      return;
    }

    // Get linked student record
    const { data: studentData } = await supabase
      .from("students")
      .select("*")
      .eq("user_id", user.id)
      .single();

    setStudent(studentData);

    // If student record exists, fetch their grades, subjects, and schedules
    if (studentData) {
      await fetchUserGrades(studentData.id);
      await fetchUserSubjects(studentData.id);
      await fetchUserSchedules(studentData.id);
    }

    setLoading(false);
  }

  async function fetchUserGrades(studentId) {
    // Get all grades for this student
    const { data: gradesData, error } = await supabase
      .from("grades")
      .select(`
        *,
        subjects (
          id,
          subject_code,
          subject_name,
          instructor
        )
      `)
      .eq("student_id", studentId);

    if (!error && gradesData) {
      setMyGrades(gradesData);
    }
  }

  async function fetchUserSubjects(studentId) {
    // Get subjects where this student is enrolled
    const { data: enrollments, error: enrollError } = await supabase
      .from("enrollments")
      .select("subject_id")
      .eq("student_id", studentId);

    if (!enrollError && enrollments && enrollments.length > 0) {
      const subjectIds = enrollments.map((e) => e.subject_id);
      const { data: subjectsData } = await supabase
        .from("subjects")
        .select("*")
        .in("id", subjectIds);

      if (subjectsData) {
        setMySubjects(subjectsData);
      }
    }
  }

  async function fetchUserSchedules(studentId) {
    // Get subjects where this student is enrolled
    const { data: enrollments, error: enrollError } = await supabase
      .from("enrollments")
      .select("subject_id")
      .eq("student_id", studentId);

    if (!enrollError && enrollments && enrollments.length > 0) {
      const subjectIds = enrollments.map((e) => e.subject_id);
      
      // Get schedules for these subjects
      const { data: schedulesData, error } = await supabase
        .from("schedules")
        .select(`
          *,
          subjects (
            id,
            subject_code,
            subject_name,
            instructor
          )
        `)
        .in("subject_id", subjectIds)
        .order("day_of_week", { ascending: true })
        .order("start_time", { ascending: true });

      if (!error && schedulesData) {
        setMySchedules(schedulesData);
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
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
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
                👤 User Dashboard
              </h1>
              <p className="text-gray-600 text-sm">
                Welcome, {profile?.full_name || user?.email}
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="px-5 py-2.5 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 active:bg-red-800 transition-all"
            >
              🚪 Logout
            </button>
          </div>
        </div>

        {/* Quick Access Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
          <Link
            to="/grades"
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-all"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-cyan-600 rounded-lg flex items-center justify-center text-2xl">
                📊
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">My Grades</h3>
                <p className="text-sm text-gray-600">View your academic performance</p>
              </div>
            </div>
          </Link>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-600 rounded-lg flex items-center justify-center text-2xl">
                📚
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">My Subjects</h3>
                <p className="text-sm text-gray-600">{mySubjects.length} enrolled</p>
              </div>
            </div>
          </div>
        </div>

        {/* My Class Schedule Section */}
        {mySchedules.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <span className="text-2xl">📅</span>
              My Class Schedule
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-4 py-3 text-left font-semibold text-gray-900">Day</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-900">Subject</th>
                    <th className="px-4 py-3 text-center font-semibold text-gray-900">Time</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-900">Room</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-900">Instructor</th>
                  </tr>
                </thead>
                <tbody>
                  {mySchedules.map((schedule) => (
                    <tr key={schedule.id} className="border-b border-gray-200 hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-md font-semibold text-sm">
                          {schedule.day_of_week}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-medium text-gray-900">
                            {schedule.subjects?.subject_name || "N/A"}
                          </p>
                          <p className="text-sm text-gray-500">
                            {schedule.subjects?.subject_code}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="font-medium text-gray-900">
                          {schedule.start_time?.substring(0, 5)} - {schedule.end_time?.substring(0, 5)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-gray-700">{schedule.room || "—"}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-gray-700">
                          {schedule.instructor || schedule.subjects?.instructor || "—"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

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
                    <span className="font-semibold">Instructor:</span> {subject.instructor || "Not assigned"}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* My Grades Summary */}
        {myGrades.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <span className="text-2xl">📊</span>
              My Grades Summary
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-4 py-3 text-left font-semibold text-gray-900">Subject</th>
                    <th className="px-4 py-3 text-center font-semibold text-gray-900">Prelim</th>
                    <th className="px-4 py-3 text-center font-semibold text-gray-900">Midterm</th>
                    <th className="px-4 py-3 text-center font-semibold text-gray-900">Semifinal</th>
                    <th className="px-4 py-3 text-center font-semibold text-gray-900">Final</th>
                    <th className="px-4 py-3 text-center font-semibold text-gray-900">Average</th>
                  </tr>
                </thead>
                <tbody>
                  {myGrades.map((grade) => {
                    const avg =
                      ((Number(grade.prelim || 0) +
                        Number(grade.midterm || 0) +
                        Number(grade.semifinal || 0) +
                        Number(grade.final || 0)) /
                        4).toFixed(2);
                    const isPassing = avg >= 75;
                    return (
                      <tr key={grade.id} className="border-b border-gray-200 hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div>
                            <p className="font-medium text-gray-900">
                              {grade.subjects?.subject_name || "N/A"}
                            </p>
                            <p className="text-sm text-gray-500">
                              {grade.subjects?.subject_code}
                            </p>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">{grade.prelim || "—"}</td>
                        <td className="px-4 py-3 text-center">{grade.midterm || "—"}</td>
                        <td className="px-4 py-3 text-center">{grade.semifinal || "—"}</td>
                        <td className="px-4 py-3 text-center">{grade.final || "—"}</td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`px-3 py-1 rounded-md font-semibold ${
                              isPassing
                                ? "bg-green-100 text-green-800"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {avg}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Student Record Not Linked */}
        {!student && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
            <div className="flex items-start gap-3">
              <div className="text-2xl">⚠️</div>
              <div>
                <h3 className="text-lg font-semibold text-yellow-900 mb-1">
                  Student Record Not Linked
                </h3>
                <p className="text-yellow-800 text-sm">
                  Your account is not linked to a student record. Contact your administrator to link your account so you can view your grades and subjects.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Contact Admin Card */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mt-6">
          <div className="flex items-start gap-3">
            <div className="text-2xl">ℹ️</div>
            <div>
              <h3 className="text-lg font-semibold text-blue-900 mb-1">
                Need Help?
              </h3>
              <p className="text-blue-800 text-sm">
                Contact your administrator if you have any questions about your account or grades.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}