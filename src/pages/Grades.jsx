// src/pages/Grades.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient.js";
import { studentsAnalyzer } from "../lib/ai.js";
import { PDFViewer } from "@react-pdf/renderer";
import ReportPDF from "../components/ReportPDF";

export default function Grades() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [student, setStudent] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [students, setStudents] = useState([]);
  const [grades, setGrades] = useState({});
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isTeacher, setIsTeacher] = useState(false);

  // ✅ Check authentication and role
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

    if (profile?.role === "admin") {
      setIsAdmin(true);
      loadSubjects();
    } else if (profile?.role === "teacher") {
      setIsTeacher(true);
      loadTeacherSubjects(profile.full_name);
    } else {
      // For regular users, get their student record and grades
      const { data: studentData, error: studentError } = await supabase
        .from("students")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (studentError) {
        console.error("❌ Error loading student record:", studentError);
        console.log("User ID:", user.id);
      }

      if (studentData) {
        console.log("Found student record:", studentData);
        setStudent(studentData);
        loadUserGrades(studentData.id);
      } else {
        console.log("No student record found for user_id:", user.id);
      }
    }
  }

  // ✅ Load subjects (admin only)
  async function loadSubjects() {
    const { data, error } = await supabase.from("subjects").select("*");
    if (error) {
      console.error("❌ Error loading subjects:", error);
      alert("Failed to load subjects.");
    } else {
      setSubjects(data || []);
    }
  }

  // ✅ Load teacher's subjects
  async function loadTeacherSubjects(teacherName) {
    const { data, error } = await supabase
      .from("subjects")
      .select("*")
      .eq("instructor", teacherName)
      .order("subject_name");

    if (error) {
      console.error("❌ Error loading teacher subjects:", error);
      alert("Failed to load subjects.");
    } else {
      setSubjects(data || []);
      if (data && data.length > 0) {
        // Auto-select first subject if available
        setSelectedSubject(data[0].id);
      }
    }
  }

  // ✅ Load user's own grades (regular users)
  async function loadUserGrades(studentId) {
    setLoading(true);
    console.log("Loading grades for student_id:", studentId);
    
    // Get enrolled subjects first
    const { data: enrollments, error: enrollError } = await supabase
      .from("enrollments")
      .select("subject_id")
      .eq("student_id", studentId);

    if (enrollError || !enrollments || enrollments.length === 0) {
      console.log("No enrollments found for student");
      setGrades({});
      setLoading(false);
      return;
    }

    const subjectIds = enrollments.map(e => e.subject_id);
    
    const { data: gradeRows, error: gradeError } = await supabase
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
      .eq("student_id", studentId)
      .in("subject_id", subjectIds);

    if (gradeError) {
      console.error("❌ Error loading grades:", gradeError);
      setLoading(false);
      return;
    }

    console.log("Fetched grade rows:", gradeRows);

    // Organize grades by subject
    const gradesBySubject = {};
    (gradeRows || []).forEach((r) => {
      if (!gradesBySubject[r.subject_id]) {
        gradesBySubject[r.subject_id] = {
          subject: r.subjects,
          grades: [],
        };
      }
      gradesBySubject[r.subject_id].grades.push(r);
    });

    console.log("Organized grades by subject:", gradesBySubject);
    setGrades(gradesBySubject);
    setLoading(false);
  }

  // ✅ Load students + grades when subject changes (admin/teacher)
  useEffect(() => {
    if (selectedSubject && (isAdmin || isTeacher)) loadStudentsAndGrades();
  }, [selectedSubject, isAdmin, isTeacher]);

  async function loadStudentsAndGrades() {
    setLoading(true);
    
    // Get enrolled students for the selected subject
    const { data: enrollments, error: enrollError } = await supabase
      .from("enrollments")
      .select("student_id")
      .eq("subject_id", selectedSubject);

    if (enrollError) {
      console.error("❌ Error loading enrollments:", enrollError);
      setLoading(false);
      return;
    }

    if (!enrollments || enrollments.length === 0) {
      setStudents([]);
      setGrades({});
      setLoading(false);
      return;
    }

    const studentIds = enrollments.map(e => e.student_id);
    const { data: studs, error: studError } = await supabase
      .from("students")
      .select("*")
      .in("id", studentIds)
      .order("first_name");
      
    if (studError) {
      console.error("❌ Error loading students:", studError);
      setLoading(false);
      return;
    }
    setStudents(studs || []);

    const { data: gradeRows, error: gradeError } = await supabase
      .from("grades")
      .select("*")
      .eq("subject_id", selectedSubject);
    if (gradeError) {
      console.error("❌ Error loading grades:", gradeError);
      setLoading(false);
      return;
    }

    const gmap = {};
    (gradeRows || []).forEach((r) => {
      gmap[r.student_id] = {
        prelim: r.prelim,
        midterm: r.midterm,
        semifinal: r.semifinal,
        final: r.final,
      };
    });
    setGrades(gmap);
    setLoading(false);
  }

  // ✅ Compute average safely
  const computeAverage = (g) => {
    const nums = ["prelim", "midterm", "semifinal", "final"].map((k) => Number(g?.[k] || 0));
    const sum = nums.reduce((a, b) => a + b, 0);
    return (sum / 4).toFixed(2);
  };

  function handleInput(id, field, value) {
    setGrades((prev) => ({
      ...prev,
      [id]: { ...prev[id], [field]: value },
    }));
  }

  // ✅ Save grades
  async function saveGrades() {
    setLoading(true);
    try {
      for (const s of students) {
        const g = grades[s.id];
        if (!g) continue;

        const { data: existing } = await supabase
          .from("grades")
          .select("id")
          .eq("student_id", s.id)
          .eq("subject_id", selectedSubject)
          .maybeSingle();

        const record = {
          student_id: s.id,
          subject_id: selectedSubject,
          prelim: Number(g.prelim || 0),
          midterm: Number(g.midterm || 0),
          semifinal: Number(g.semifinal || 0),
          final: Number(g.final || 0),
        };

        if (existing) {
          const { error: updateError } = await supabase
            .from("grades")
            .update(record)
            .eq("id", existing.id);
          if (updateError) console.error("❌ Update failed:", updateError);
        } else {
          const { error: insertError } = await supabase.from("grades").insert([record]);
          if (insertError) console.error("❌ Insert failed:", insertError);
        }
      }
      alert("✅ Grades saved successfully!");
    } catch (e) {
      console.error("❌ Unexpected error:", e);
      alert("Save failed. Check console.");
    }
    setLoading(false);
  }

  async function generateReport() {
    setLoading(true);
    const r = await studentsAnalyzer(selectedSubject);
    setReport(r);
    setLoading(false);
  }

  const selectedSubjectName = subjects.find((s) => s.id == selectedSubject)?.subject_name || "";

  // If user is not admin and has no student record
  if (!isAdmin && !student) {
    return (
      <div className="min-h-screen bg-gray-100 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-8 text-center">
            <div className="text-5xl mb-4">⚠️</div>
            <h3 className="text-xl font-bold text-yellow-900 mb-2">
              Student Record Not Linked
            </h3>
            <p className="text-yellow-800 mb-4">
              Your account is not linked to a student record. Contact your administrator to link your account so you can view your grades.
            </p>
            <button
              onClick={() => navigate("/dashboard")}
              className="px-6 py-2.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-all"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  // User view (read-only, their own grades)
  if (!isAdmin && student) {
    const userGrades = Object.values(grades).flatMap((g) => g.grades || []);
    const hasGrades = Object.keys(grades).length > 0;
    
    return (
      <div className="min-h-screen bg-gray-100 p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header Section */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white text-xl font-bold">
                  📊
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">My Grades</h1>
                  <p className="text-gray-600 text-sm">View your academic performance</p>
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    if (student) loadUserGrades(student.id);
                  }}
                  className="px-5 py-2.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-all"
                >
                  🔄 Refresh
                </button>
                <button
                  onClick={() => navigate("/dashboard")}
                  className="px-5 py-2.5 bg-gray-600 text-white font-semibold rounded-lg hover:bg-gray-700 transition-all"
                >
                  ← Back
                </button>
              </div>
            </div>
          </div>

          {!hasGrades || userGrades.length === 0 ? (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
              <div className="text-5xl mb-4">📚</div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">No Grades Available</h3>
              <p className="text-gray-600 mb-4">You don't have any grades recorded yet.</p>
              <button
                onClick={() => {
                  if (student) loadUserGrades(student.id);
                }}
                className="px-6 py-2.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-all"
              >
                🔄 Refresh
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {Object.values(grades).map((subjectData, idx) => {
                const grade = subjectData.grades[0];
                const avg = computeAverage(grade);
                const isPassing = avg >= 75;
                return (
                  <div key={idx} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                    <div className="mb-4">
                      <h3 className="text-xl font-bold text-gray-900 mb-1">
                        {subjectData.subject?.subject_name}
                      </h3>
                      <p className="text-gray-600 text-sm">
                        Code: {subjectData.subject?.subject_code} | Instructor: {subjectData.subject?.instructor || "Not assigned"}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Prelim</p>
                        <p className="text-lg font-semibold text-gray-900">{grade.prelim || "—"}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Midterm</p>
                        <p className="text-lg font-semibold text-gray-900">{grade.midterm || "—"}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Semifinal</p>
                        <p className="text-lg font-semibold text-gray-900">{grade.semifinal || "—"}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Final</p>
                        <p className="text-lg font-semibold text-gray-900">{grade.final || "—"}</p>
                      </div>
                    </div>
                    <div className="pt-4 border-t border-gray-200">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-gray-700">Average:</span>
                        <span
                          className={`px-4 py-2 rounded-lg font-bold text-lg ${
                            isPassing
                              ? "bg-green-100 text-green-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {avg}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Admin view (full management)
  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
            <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white text-xl font-bold">
                📊
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {isTeacher ? "My Grade Management" : "Grade Management"}
                </h1>
                <p className="text-gray-600 text-sm">
                  {isTeacher ? "Manage grades for your students" : "Manage student grades and generate performance reports"}
                </p>
              </div>
            </div>
            <button
              onClick={() => navigate(isAdmin ? "/admin" : "/teacher")}
              className="px-5 py-2.5 bg-gray-600 text-white font-semibold rounded-lg hover:bg-gray-700 transition-all"
            >
              ← Back
            </button>
          </div>
        </div>

        {/* Subject Selector Card */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5 mb-5">
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Select Subject
          </label>
          <select
            className="w-full max-w-md px-4 py-2.5 bg-white border border-gray-300 rounded-lg focus:border-blue-600 focus:ring-2 focus:ring-blue-200 transition-all outline-none text-gray-900"
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
          >
            <option value="">Choose a subject...</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.subject_name}
              </option>
            ))}
          </select>
        </div>

        {selectedSubject && (
          <>
            {/* Subject Info Banner */}
            <div className="bg-blue-600 rounded-lg shadow-sm p-5 mb-5 text-white">
              <h2 className="text-2xl font-bold mb-1">{selectedSubjectName}</h2>
              <p className="text-blue-100">
                {students.length} student{students.length !== 1 ? 's' : ''} enrolled
              </p>
            </div>

            {/* Grades Table Card */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden mb-5">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="px-4 py-3 text-left font-semibold text-gray-900 sticky left-0 bg-gray-50 z-10">
                        Student Name
                      </th>
                      <th className="px-4 py-3 text-center font-semibold text-gray-900">Prelim</th>
                      <th className="px-4 py-3 text-center font-semibold text-gray-900">Midterm</th>
                      <th className="px-4 py-3 text-center font-semibold text-gray-900">Semifinal</th>
                      <th className="px-4 py-3 text-center font-semibold text-gray-900">Final</th>
                      <th className="px-4 py-3 text-center font-semibold text-gray-900 bg-gray-100">
                        Average
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="p-12 text-center">
                          <div className="text-5xl mb-4">👥</div>
                          <h3 className="text-xl font-bold text-gray-900 mb-2">No Students Enrolled</h3>
                          <p className="text-gray-600 mb-4">
                            No students are enrolled in this subject yet.
                          </p>
                          <p className="text-sm text-gray-500">
                            Go to Students page to enroll students in this subject.
                          </p>
                        </td>
                      </tr>
                    ) : (
                      students.map((s, idx) => {
                      const g = grades[s.id] || {};
                      const avg = computeAverage(g);
                      const isPassing = avg >= 75;
                      return (
                        <tr
                          key={s.id}
                          className={`border-b border-gray-200 hover:bg-gray-50 transition-colors ${
                            idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                          }`}
                        >
                          <td className="px-4 py-3 font-medium text-gray-900 sticky left-0 bg-inherit z-10">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold text-sm">
                                {(s.first_name?.[0] || s.name?.[0] || '?').toUpperCase()}
                              </div>
                              <span>
                                {s.first_name
                                  ? `${s.first_name} ${s.last_name || ""}`
                                  : s.name}
                              </span>
                            </div>
                          </td>
                          {["prelim", "midterm", "semifinal", "final"].map((term) => (
                            <td key={term} className="px-4 py-3 text-center">
                              <input
                                value={g[term] || ""}
                                onChange={(e) => handleInput(s.id, term, e.target.value)}
                                className="w-20 px-3 py-2 border border-gray-300 rounded-md text-center font-medium focus:border-blue-600 focus:ring-2 focus:ring-blue-200 outline-none transition-all text-gray-900"
                                type="number"
                                min="0"
                                max="100"
                                placeholder="--"
                              />
                            </td>
                          ))}
                          <td className="px-4 py-3 text-center bg-gray-50">
                            <div
                              className={`inline-flex items-center justify-center px-3 py-1.5 rounded-md font-semibold text-base ${
                                isPassing
                                  ? "bg-green-100 text-green-800"
                                  : "bg-red-100 text-red-800"
                              }`}
                            >
                              {avg}
                            </div>
                          </td>
                        </tr>
                      );
                    }))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3 mb-5">
              {(isAdmin || isTeacher) && (
                <button
                  onClick={saveGrades}
                  disabled={loading}
                  className="px-6 py-2.5 bg-green-600 text-white font-semibold rounded-lg shadow-sm hover:bg-green-700 active:bg-green-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? "Saving..." : "💾 Save Grades"}
                </button>
              )}
              {isAdmin && (
                <button
                  onClick={generateReport}
                  disabled={loading}
                  className="px-6 py-2.5 bg-blue-600 text-white font-semibold rounded-lg shadow-sm hover:bg-blue-700 active:bg-blue-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? "Generating..." : "📊 Generate AI Report"}
                </button>
              )}
            </div>

            {/* Report PDF Viewer */}
            {report && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="bg-gray-800 px-5 py-3 text-white font-semibold">
                  📄 Performance Analysis Report
                </div>
                <div style={{ height: 600 }} className="p-4">
                  <PDFViewer width="100%" height="100%" className="rounded-lg">
                    <ReportPDF
                      subjectName={selectedSubjectName}
                      report={report}
                      students={students}
                      grades={grades}
                    />
                  </PDFViewer>
                </div>
              </div>
            )}
          </>
        )}

        {/* Empty State */}
        {!selectedSubject && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
            <div className="text-5xl mb-4">📚</div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">No Subject Selected</h3>
            <p className="text-gray-600">Please select a subject to view and manage grades</p>
          </div>
        )}
      </div>
    </div>
  );
}