// src/pages/Students.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient.js";

export default function Students() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [students, setStudents] = useState([]);
  const [users, setUsers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [mySubjects, setMySubjects] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ id: null, first_name: "", last_name: "", student_number: "", course: "", year_level: 1, user_id: "" });
  const [selectedSubjects, setSelectedSubjects] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [userSearchTerm, setUserSearchTerm] = useState("");
  const [subjectSearchTerm, setSubjectSearchTerm] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [isTeacher, setIsTeacher] = useState(false);
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [selectedStudentForEnrollment, setSelectedStudentForEnrollment] = useState(null);
  const [selectedSubjectsForEnrollment, setSelectedSubjectsForEnrollment] = useState([]);
  const [enrollSearchTerm, setEnrollSearchTerm] = useState("");
  const [showQuickEnroll, setShowQuickEnroll] = useState(false);

  async function fetchStudents() {
    const { data, error } = await supabase
      .from("students")
      .select("*")
      .order("first_name");
    
    if (error) {
      console.error(error);
      setStudents([]);
      return;
    }

    // Fetch user profiles and enrollments separately and join them
    if (data && data.length > 0) {
      const userIds = data.map(s => s.user_id).filter(Boolean);
      const studentIds = data.map(s => s.id);
      
      // Fetch user profiles
      let profiles = [];
      if (userIds.length > 0) {
        const { data: profilesData } = await supabase
          .from("user_profiles")
          .select("user_id, email, full_name")
          .in("user_id", userIds);
        profiles = profilesData || [];
      }

      // Fetch enrollments count
      const { data: enrollmentsData } = await supabase
        .from("enrollments")
        .select("student_id")
        .in("student_id", studentIds);

      // Count enrollments per student
      const enrollmentCounts = {};
      (enrollmentsData || []).forEach(e => {
        enrollmentCounts[e.student_id] = (enrollmentCounts[e.student_id] || 0) + 1;
      });

      // Join profiles and enrollment counts with students
      const studentsWithProfiles = data.map(student => ({
        ...student,
        user_profiles: profiles.find(p => p.user_id === student.user_id) || null,
        enrollment_count: enrollmentCounts[student.id] || 0
      }));
      
      setStudents(studentsWithProfiles);
    } else {
      setStudents([]);
    }
  }

  async function fetchUsers() {
    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("role", "user")
      .order("full_name");
    if (error) console.error(error);
    else setUsers(data || []);
  }

  async function fetchSubjects() {
    const { data, error } = await supabase
      .from("subjects")
      .select("*")
      .order("subject_name");
    if (error) console.error(error);
    else setSubjects(data || []);
  }

  async function fetchEnrollments(studentId) {
    const { data, error } = await supabase
      .from("enrollments")
      .select("subject_id")
      .eq("student_id", studentId);
    
    if (!error && data) {
      return data.map(e => e.subject_id);
    }
    return [];
  }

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
      fetchStudents();
      fetchUsers();
      fetchSubjects();
    } else if (profile?.role === "teacher") {
      setIsTeacher(true);
      fetchTeacherSubjects(profile.full_name);
      fetchUsers();
    } else {
      navigate("/dashboard");
    }
  }

  async function fetchTeacherSubjects(teacherName) {
    // Get subjects where this teacher is the instructor
    const { data: teacherSubjects, error } = await supabase
      .from("subjects")
      .select("*")
      .eq("instructor", teacherName)
      .order("subject_name");

    if (!error && teacherSubjects) {
      setMySubjects(teacherSubjects);
      setSubjects(teacherSubjects); // For enrollment dropdown
      fetchTeacherStudents(teacherSubjects.map(s => s.id));
    }
  }

  async function fetchTeacherStudents(subjectIds) {
    // For teachers, show ALL students (not just enrolled ones) so they can enroll new students
    const { data: studentsData, error } = await supabase
      .from("students")
      .select("*")
      .order("first_name");

    if (error) {
      console.error(error);
      setStudents([]);
      return;
    }

    // Join with user profiles and enrollment counts
    if (studentsData && studentsData.length > 0) {
      const userIds = studentsData.map(s => s.user_id).filter(Boolean);
      const studentIds = studentsData.map(s => s.id);

      let profiles = [];
      if (userIds.length > 0) {
        const { data: profilesData } = await supabase
          .from("user_profiles")
          .select("user_id, email, full_name")
          .in("user_id", userIds);
        profiles = profilesData || [];
      }

      // Get enrollments for teacher's subjects only
      const { data: enrollmentsData } = await supabase
        .from("enrollments")
        .select("student_id, subject_id")
        .in("student_id", studentIds)
        .in("subject_id", subjectIds);

      // Count enrollments in teacher's subjects per student
      const enrollmentCounts = {};
      (enrollmentsData || []).forEach(e => {
        if (!enrollmentCounts[e.student_id]) {
          enrollmentCounts[e.student_id] = 0;
        }
        enrollmentCounts[e.student_id]++;
      });

      const studentsWithProfiles = studentsData.map(student => ({
        ...student,
        user_profiles: profiles.find(p => p.user_id === student.user_id) || null,
        enrollment_count: enrollmentCounts[student.id] || 0
      }));

      setStudents(studentsWithProfiles);
    } else {
      setStudents([]);
    }
  }

  async function save(e) {
    e?.preventDefault();
    try {
      const studentData = {
        student_number: form.student_number,
        first_name: form.first_name,
        last_name: form.last_name,
        course: form.course,
        year_level: Number(form.year_level),
        user_id: form.user_id || null
      };

      let studentId;
      if (form.id) {
        await supabase.from("students").update(studentData).eq("id", form.id);
        studentId = form.id;
      } else {
        const { data: newStudent, error: insertError } = await supabase
          .from("students")
          .insert([studentData])
          .select()
          .single();
        
        if (insertError) throw insertError;
        studentId = newStudent.id;
      }

      // Handle enrollments
      if (studentId) {
        // Get current enrollments
        const currentEnrollments = await fetchEnrollments(studentId);
        
        // Remove enrollments that are no longer selected
        const toRemove = currentEnrollments.filter(id => !selectedSubjects.includes(id));
        if (toRemove.length > 0) {
          await supabase
            .from("enrollments")
            .delete()
            .eq("student_id", studentId)
            .in("subject_id", toRemove);
        }

        // Add new enrollments
        const toAdd = selectedSubjects.filter(id => !currentEnrollments.includes(id));
        if (toAdd.length > 0) {
          const enrollmentData = toAdd.map(subjectId => ({
            student_id: studentId,
            subject_id: subjectId
          }));
          await supabase.from("enrollments").insert(enrollmentData);
        }
      }

      setModalOpen(false);
      setForm({ id: null, first_name: "", last_name: "", student_number: "", course: "", year_level: 1, user_id: "" });
      setSelectedSubjects([]);
      fetchStudents();
    } catch (err) { 
      console.error(err); 
      alert("Save failed: " + err.message); 
    }
  }

  async function remove(id) {
    if (!confirm("Delete this student?")) return;
    await supabase.from("students").delete().eq("id", id);
    fetchStudents();
  }

  async function openEdit(s) {
    setForm({ 
      id: s.id, 
      student_number: s.student_number, 
      first_name: s.first_name, 
      last_name: s.last_name, 
      course: s.course, 
      year_level: s.year_level,
      user_id: s.user_id || ""
    });
    
    // Load existing enrollments
    const enrollments = await fetchEnrollments(s.id);
    setSelectedSubjects(enrollments);
    
    // Reset search terms when opening modal
    setUserSearchTerm("");
    setSubjectSearchTerm("");
    
    setModalOpen(true);
  }

  async function openEnrollModal(student) {
    setSelectedStudentForEnrollment(student);
    
    // Get current enrollments for this student in teacher's subjects
    const currentEnrollments = await fetchEnrollments(student.id);
    // Filter to only show enrollments in teacher's subjects
    const teacherSubjectIds = mySubjects.map(s => s.id);
    const enrolledInTeacherSubjects = currentEnrollments.filter(id => teacherSubjectIds.includes(id));
    setSelectedSubjectsForEnrollment(enrolledInTeacherSubjects);
    
    setEnrollModalOpen(true);
  }

  async function saveEnrollment() {
    if (!selectedStudentForEnrollment || selectedSubjectsForEnrollment.length === 0) {
      alert("Please select at least one subject to enroll the student in.");
      return;
    }

    try {
      const studentId = selectedStudentForEnrollment.id;
      
      // Get current enrollments for this student in teacher's subjects
      const currentEnrollments = await fetchEnrollments(studentId);
      const teacherSubjectIds = mySubjects.map(s => s.id);
      const enrolledInTeacherSubjects = currentEnrollments.filter(id => teacherSubjectIds.includes(id));
      
      // Remove enrollments that are no longer selected
      const toRemove = enrolledInTeacherSubjects.filter(id => !selectedSubjectsForEnrollment.includes(id));
      if (toRemove.length > 0) {
        await supabase
          .from("enrollments")
          .delete()
          .eq("student_id", studentId)
          .in("subject_id", toRemove);
      }

      // Add new enrollments
      const toAdd = selectedSubjectsForEnrollment.filter(id => !enrolledInTeacherSubjects.includes(id));
      if (toAdd.length > 0) {
        const enrollmentData = toAdd.map(subjectId => ({
          student_id: studentId,
          subject_id: subjectId
        }));
        await supabase.from("enrollments").insert(enrollmentData);
      }

      alert("Student enrollment updated successfully!");
      setEnrollModalOpen(false);
      setSelectedStudentForEnrollment(null);
      setSelectedSubjectsForEnrollment([]);
      
      // Refresh the student list
      if (isTeacher && mySubjects.length > 0) {
        fetchTeacherStudents(mySubjects.map(s => s.id));
      } else {
        fetchStudents();
      }
    } catch (err) {
      console.error(err);
      alert("Failed to update enrollment: " + err.message);
    }
  }

  const filteredStudents = students.filter(s =>
    s.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.student_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.course?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white text-xl font-bold">
                👥
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {isTeacher ? "My Students" : "Student Management"}
                </h1>
                <p className="text-gray-600 text-sm">
                  {isTeacher ? "View and manage students in your classes" : "Manage and organize student records"}
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              {isAdmin && (
                <button
                  onClick={() => {
                    setForm({ id: null, first_name: "", last_name: "", student_number: "", course: "", year_level: 1, user_id: "" });
                    setSelectedSubjects([]);
                    setUserSearchTerm("");
                    setSubjectSearchTerm("");
                    setModalOpen(true);
                  }}
                  className="w-full sm:w-auto px-5 py-2.5 bg-blue-600 text-white font-semibold rounded-lg shadow-sm hover:bg-blue-700 active:bg-blue-800 transition-all"
                >
                  + Add Student
                </button>
              )}
              <button
                onClick={() => navigate(isAdmin ? "/admin" : "/teacher")}
                className="w-full sm:w-auto px-5 py-2.5 bg-gray-600 text-white font-semibold rounded-lg hover:bg-gray-700 transition-all"
              >
                ← Back
              </button>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium mb-1">Total Students</p>
                <p className="text-2xl font-bold text-gray-900">{students.length}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center text-2xl">
                👥
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium mb-1">Courses</p>
                <p className="text-2xl font-bold text-gray-900">
                  {new Set(students.map(s => s.course).filter(Boolean)).size}
                </p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center text-2xl">
                📚
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium mb-1">Filtered Results</p>
                <p className="text-2xl font-bold text-gray-900">{filteredStudents.length}</p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center text-2xl">
                🔍
              </div>
            </div>
          </div>
        </div>

        {/* Quick Enroll Section for Teachers */}
        {isTeacher && (
          <div className="bg-gradient-to-r from-orange-50 to-yellow-50 rounded-lg shadow-sm border border-orange-200 p-5 mb-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-orange-600 rounded-lg flex items-center justify-center text-white text-xl">
                  📝
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Quick Enroll Students</h3>
                  <p className="text-sm text-gray-600">Search and enroll students in your classes quickly</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowQuickEnroll(!showQuickEnroll);
                  setEnrollSearchTerm("");
                }}
                className="px-4 py-2 bg-orange-600 text-white font-semibold rounded-lg hover:bg-orange-700 transition-all text-sm"
              >
                {showQuickEnroll ? "✕ Close" : "🔍 Search & Enroll"}
              </button>
            </div>

            {showQuickEnroll && (
              <div className="space-y-4">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search students by name, student number, or course..."
                    value={enrollSearchTerm}
                    onChange={(e) => setEnrollSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-10 py-3 bg-white border-2 border-orange-300 rounded-lg focus:border-orange-600 focus:ring-2 focus:ring-orange-200 outline-none transition-all text-gray-900"
                  />
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-orange-500">🔍</span>
                  {enrollSearchTerm && (
                    <button
                      onClick={() => setEnrollSearchTerm("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {enrollSearchTerm && (
                  <div className="bg-white rounded-lg border border-orange-200 max-h-64 overflow-y-auto">
                    {filteredStudents
                      .filter(s =>
                        s.first_name?.toLowerCase().includes(enrollSearchTerm.toLowerCase()) ||
                        s.last_name?.toLowerCase().includes(enrollSearchTerm.toLowerCase()) ||
                        s.student_number?.toLowerCase().includes(enrollSearchTerm.toLowerCase()) ||
                        s.course?.toLowerCase().includes(enrollSearchTerm.toLowerCase())
                      )
                      .slice(0, 10)
                      .map((student) => (
                        <div
                          key={student.id}
                          className="flex items-center justify-between p-3 border-b border-gray-100 hover:bg-orange-50 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-orange-600 flex items-center justify-center text-white font-semibold text-sm">
                              {student.first_name?.[0]?.toUpperCase() || '?'}
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">
                                {student.first_name} {student.last_name}
                              </p>
                              <p className="text-xs text-gray-500">
                                {student.student_number} • {student.course || 'No course'}
                              </p>
                            </div>
                          </div>
                          <button
                            onClick={() => openEnrollModal(student)}
                            className="px-4 py-2 bg-orange-600 text-white font-semibold rounded-lg hover:bg-orange-700 transition-all text-sm"
                          >
                            📝 Enroll
                          </button>
                        </div>
                      ))}
                    {filteredStudents.filter(s =>
                      s.first_name?.toLowerCase().includes(enrollSearchTerm.toLowerCase()) ||
                      s.last_name?.toLowerCase().includes(enrollSearchTerm.toLowerCase()) ||
                      s.student_number?.toLowerCase().includes(enrollSearchTerm.toLowerCase()) ||
                      s.course?.toLowerCase().includes(enrollSearchTerm.toLowerCase())
                    ).length === 0 && (
                      <div className="p-8 text-center">
                        <div className="text-4xl mb-2">🔍</div>
                        <p className="text-gray-600 font-medium">No students found</p>
                        <p className="text-sm text-gray-500 mt-1">Try a different search term</p>
                      </div>
                    )}
                  </div>
                )}

                {!enrollSearchTerm && (
                  <div className="bg-white rounded-lg border border-orange-200 p-4 text-center">
                    <p className="text-gray-600 text-sm">
                      Start typing to search for students...
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Search Bar */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-5">
          <div className="relative">
            <input
              type="text"
              placeholder="Search by name, student number, or course..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:border-blue-600 focus:ring-2 focus:ring-blue-200 outline-none transition-all text-gray-900"
            />
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
            {searchTerm && (
              <button
                onClick={() => setSearchTerm("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Students Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-4 py-3 text-left font-semibold text-gray-900 w-16">#</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-900">Student Number</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-900">Name</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-900">Course</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-900">Year Level</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-900">Linked User</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-900">Enrolled Subjects</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-900 w-48">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="p-12 text-center">
                      <div className="text-5xl mb-4">🔭</div>
                      <p className="text-gray-900 text-lg font-semibold">No students found</p>
                      <p className="text-gray-600 text-sm">Try adjusting your search or add a new student</p>
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((s, i) => (
                    <tr
                      key={s.id}
                      className={`border-b border-gray-200 hover:bg-gray-50 transition-colors ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                        }`}
                    >
                      <td className="px-4 py-3 text-gray-600 font-medium">{i + 1}</td>
                      <td className="px-4 py-3">
                        <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-md font-medium text-sm">
                          {s.student_number}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold text-sm">
                            {s.first_name?.[0]?.toUpperCase() || '?'}
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">
                              {s.first_name} {s.last_name}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-gray-700 font-medium">{s.course || '—'}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="px-3 py-1 bg-gray-100 text-gray-800 rounded-full font-semibold text-sm">
                          Year {s.year_level}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {s.user_profiles ? (
                          <div>
                            <p className="text-sm font-medium text-gray-900">{s.user_profiles.full_name}</p>
                            <p className="text-xs text-gray-500">{s.user_profiles.email}</p>
                          </div>
                        ) : (
                          <span className="text-sm text-gray-400">Not linked</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`px-3 py-1 rounded-full font-semibold text-sm ${
                          s.enrollment_count > 0 
                            ? "bg-green-100 text-green-800" 
                            : "bg-gray-100 text-gray-600"
                        }`}>
                          {s.enrollment_count || 0} subject{s.enrollment_count !== 1 ? 's' : ''}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          {isAdmin && (
                            <>
                              <button
                                onClick={() => openEdit(s)}
                                className="px-4 py-1.5 bg-green-600 text-white rounded-md font-medium hover:bg-green-700 active:bg-green-800 transition-all text-sm"
                              >
                                ✏️ Edit
                              </button>
                              <button
                                onClick={() => remove(s.id)}
                                className="px-4 py-1.5 bg-red-600 text-white rounded-md font-medium hover:bg-red-700 active:bg-red-800 transition-all text-sm"
                              >
                                🗑️ Delete
                              </button>
                            </>
                          )}
                          {isTeacher && (
                            <button
                              onClick={() => openEnrollModal(s)}
                              className="px-4 py-1.5 bg-orange-600 text-white rounded-md font-medium hover:bg-orange-700 active:bg-orange-800 transition-all text-sm"
                            >
                              📝 Enroll in Classes
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl my-8 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="bg-blue-600 px-6 py-4 rounded-t-lg">
              <h2 className="text-xl font-bold text-white">
                {form.id ? "✏️ Edit Student" : "➕ Add New Student"}
              </h2>
            </div>

            {/* Modal Body */}
            <form onSubmit={save} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Student Number *
                </label>
                <input
                  required
                  placeholder="e.g., 2024-12345"
                  value={form.student_number}
                  onChange={e => setForm({ ...form, student_number: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:border-blue-600 focus:ring-2 focus:ring-blue-200 outline-none transition-all text-gray-900"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  First Name *
                </label>
                <input
                  required
                  placeholder="Enter first name"
                  value={form.first_name}
                  onChange={e => setForm({ ...form, first_name: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:border-blue-600 focus:ring-2 focus:ring-blue-200 outline-none transition-all text-gray-900"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Last Name
                </label>
                <input
                  placeholder="Enter last name"
                  value={form.last_name}
                  onChange={e => setForm({ ...form, last_name: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:border-blue-600 focus:ring-2 focus:ring-blue-200 outline-none transition-all text-gray-900"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Course
                </label>
                <input
                  placeholder="e.g., BS Information Technology"
                  value={form.course}
                  onChange={e => setForm({ ...form, course: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:border-blue-600 focus:ring-2 focus:ring-blue-200 outline-none transition-all text-gray-900"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Year Level
                </label>
                <select
                  value={form.year_level}
                  onChange={e => setForm({ ...form, year_level: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:border-blue-600 focus:ring-2 focus:ring-blue-200 outline-none transition-all text-gray-900"
                >
                  {[1, 2, 3, 4, 5].map(year => (
                    <option key={year} value={year}>Year {year}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Link to User Account (Optional)
                </label>
                
                {/* Search Bar for Users */}
                <div className="mb-2">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search users by name or email..."
                      value={userSearchTerm}
                      onChange={(e) => setUserSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-10 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:border-blue-600 focus:ring-2 focus:ring-blue-200 outline-none transition-all text-gray-900"
                    />
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
                    {userSearchTerm && (
                      <button
                        type="button"
                        onClick={() => setUserSearchTerm("")}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>

                {/* Filtered Users Dropdown */}
                <div className="border border-gray-300 rounded-lg max-h-48 overflow-y-auto bg-gray-50">
                  {(() => {
                    const filteredUsers = users.filter(user =>
                      !userSearchTerm || 
                      user.full_name?.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
                      user.email?.toLowerCase().includes(userSearchTerm.toLowerCase())
                    );

                    if (filteredUsers.length === 0) {
                      return (
                        <div className="p-4 text-center text-gray-500 text-sm">
                          No users found matching "{userSearchTerm}"
                        </div>
                      );
                    }

                    return (
                      <div className="p-2">
                        <label className="flex items-center gap-3 p-2 hover:bg-white rounded cursor-pointer mb-1">
                          <input
                            type="radio"
                            name="user_selection"
                            checked={form.user_id === ""}
                            onChange={() => setForm({ ...form, user_id: "" })}
                            className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                          />
                          <div className="flex-1">
                            <span className="font-medium text-gray-700">No user linked</span>
                          </div>
                        </label>
                        {filteredUsers.map(user => (
                          <label key={user.user_id} className="flex items-center gap-3 p-2 hover:bg-white rounded cursor-pointer">
                            <input
                              type="radio"
                              name="user_selection"
                              checked={form.user_id === user.user_id}
                              onChange={() => setForm({ ...form, user_id: user.user_id })}
                              className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                            />
                            <div className="flex-1">
                              <span className="font-medium text-gray-900">{user.full_name || "N/A"}</span>
                              <span className="text-sm text-gray-500 ml-2">({user.email})</span>
                            </div>
                          </label>
                        ))}
                      </div>
                    );
                  })()}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Link this student record to a user account to allow them to view their grades. Use the search bar above to find users quickly.
                </p>
                {form.user_id && (
                  <p className="text-xs text-blue-600 mt-1 font-medium">
                    ✓ User account linked
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Enroll in Subjects *
                </label>
                
                {/* Search Bar for Subjects */}
                <div className="mb-2">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search subjects by name or code..."
                      value={subjectSearchTerm}
                      onChange={(e) => setSubjectSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-10 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:border-blue-600 focus:ring-2 focus:ring-blue-200 outline-none transition-all text-gray-900"
                    />
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
                    {subjectSearchTerm && (
                      <button
                        type="button"
                        onClick={() => setSubjectSearchTerm("")}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>

                {/* Filtered Subjects List */}
                <div className="border border-gray-300 rounded-lg p-3 max-h-48 overflow-y-auto bg-gray-50">
                  {subjects.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center py-4">
                      No subjects available. Please add subjects first.
                    </p>
                  ) : (() => {
                    const filteredSubjects = subjects.filter(subject =>
                      !subjectSearchTerm ||
                      subject.subject_name?.toLowerCase().includes(subjectSearchTerm.toLowerCase()) ||
                      subject.subject_code?.toLowerCase().includes(subjectSearchTerm.toLowerCase())
                    );

                    if (filteredSubjects.length === 0) {
                      return (
                        <div className="p-4 text-center text-gray-500 text-sm">
                          No subjects found matching "{subjectSearchTerm}"
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-2">
                        {filteredSubjects.map(subject => (
                          <label key={subject.id} className="flex items-center gap-3 p-2 hover:bg-white rounded cursor-pointer">
                            <input
                              type="checkbox"
                              checked={selectedSubjects.includes(subject.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedSubjects([...selectedSubjects, subject.id]);
                                } else {
                                  setSelectedSubjects(selectedSubjects.filter(id => id !== subject.id));
                                }
                              }}
                              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                            />
                            <div className="flex-1">
                              <span className="font-medium text-gray-900">{subject.subject_name}</span>
                              <span className="text-sm text-gray-500 ml-2">({subject.subject_code})</span>
                            </div>
                          </label>
                        ))}
                      </div>
                    );
                  })()}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Select subjects this student is enrolled in. This determines which schedules and grades they can see. Use the search bar above to find subjects quickly.
                </p>
                {selectedSubjects.length > 0 && (
                  <p className="text-xs text-blue-600 mt-1 font-medium">
                    ✓ {selectedSubjects.length} subject{selectedSubjects.length !== 1 ? 's' : ''} selected
                  </p>
                )}
              </div>

              {/* Modal Actions */}
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 px-6 py-2.5 bg-gray-200 text-gray-700 font-semibold rounded-lg hover:bg-gray-300 active:bg-gray-400 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-2.5 bg-blue-600 text-white font-semibold rounded-lg shadow-sm hover:bg-blue-700 active:bg-blue-800 transition-all"
                >
                  {form.id ? 'Update' : 'Add'} Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Enrollment Modal for Teachers */}
      {enrollModalOpen && selectedStudentForEnrollment && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl my-8 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="bg-orange-600 px-6 py-4 rounded-t-lg">
              <h2 className="text-xl font-bold text-white">
                📝 Enroll Student in Classes
              </h2>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800 mb-1">
                  <span className="font-semibold">Student:</span> {selectedStudentForEnrollment.first_name} {selectedStudentForEnrollment.last_name}
                </p>
                <p className="text-sm text-blue-800">
                  <span className="font-semibold">Student Number:</span> {selectedStudentForEnrollment.student_number}
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Select Classes to Enroll *
                </label>
                {mySubjects.length === 0 ? (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <p className="text-yellow-800 text-sm">
                      No subjects assigned to you. Contact admin to assign subjects.
                    </p>
                  </div>
                ) : (
                  <div className="max-h-60 overflow-y-auto border border-gray-300 rounded-lg p-3 space-y-2">
                    {mySubjects.map(subject => (
                      <label
                        key={subject.id}
                        className="flex items-center space-x-3 cursor-pointer hover:bg-gray-50 p-2 rounded-md"
                      >
                        <input
                          type="checkbox"
                          value={subject.id}
                          checked={selectedSubjectsForEnrollment.includes(subject.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedSubjectsForEnrollment([...selectedSubjectsForEnrollment, subject.id]);
                            } else {
                              setSelectedSubjectsForEnrollment(
                                selectedSubjectsForEnrollment.filter(id => id !== subject.id)
                              );
                            }
                          }}
                          className="w-4 h-4 text-orange-600 border-gray-300 rounded focus:ring-orange-500"
                        />
                        <div className="flex-1">
                          <span className="text-sm font-medium text-gray-900">
                            {subject.subject_name}
                          </span>
                          <span className="text-xs text-gray-500 ml-2">
                            ({subject.subject_code})
                          </span>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
                <p className="text-xs text-gray-500 mt-2">
                  Select the classes this student should be enrolled in. You can only enroll students in subjects you teach.
                </p>
              </div>

              {/* Modal Footer */}
              <div className="flex gap-3 pt-4 border-t border-gray-200">
                <button
                  onClick={saveEnrollment}
                  disabled={selectedSubjectsForEnrollment.length === 0}
                  className="flex-1 px-6 py-2.5 bg-orange-600 text-white font-semibold rounded-lg hover:bg-orange-700 active:bg-orange-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  💾 Save Enrollment
                </button>
                <button
                  onClick={() => {
                    setEnrollModalOpen(false);
                    setSelectedStudentForEnrollment(null);
                    setSelectedSubjectsForEnrollment([]);
                  }}
                  className="px-6 py-2.5 bg-gray-200 text-gray-700 font-semibold rounded-lg hover:bg-gray-300 active:bg-gray-400 transition-all"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}