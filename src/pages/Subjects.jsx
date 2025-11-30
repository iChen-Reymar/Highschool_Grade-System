import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient.js";

export default function Subjects() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    id: null,
    subject_code: "",
    subject_name: "",
    instructor: "",
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [isTeacher, setIsTeacher] = useState(false);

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

    const { data: profile } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("user_id", user.id)
      .single();

    setProfile(profile);

    if (profile?.role === "admin") {
      setIsAdmin(true);
      fetchAll();
    } else if (profile?.role === "teacher") {
      setIsTeacher(true);
      fetchTeacherSubjects(profile.full_name);
    } else {
      navigate("/dashboard");
    }
  }

  // 🔹 Fetch all subjects (admin only)
  async function fetchAll() {
    const { data, error } = await supabase.from("subjects").select("*").order("subject_name");
    if (error) {
      console.error("❌ Fetch subjects error:", error.message);
      alert("Error fetching subjects: " + error.message);
    } else {
      console.log("✅ Subjects fetched:", data);
      setSubjects(data || []);
    }
  }

  // 🔹 Fetch teacher's subjects
  async function fetchTeacherSubjects(teacherName) {
    const { data, error } = await supabase
      .from("subjects")
      .select("*")
      .eq("instructor", teacherName)
      .order("subject_name");

    if (error) {
      console.error("❌ Fetch teacher subjects error:", error.message);
      alert("Error fetching subjects: " + error.message);
    } else {
      setSubjects(data || []);
    }
  }

  // 🔹 Save (insert or update)
  async function save(e) {
    e?.preventDefault();

    let error;
    if (form.id) {
      // UPDATE existing subject
      const { error: updateError } = await supabase
        .from("subjects")
        .update({
          subject_code: form.subject_code,
          subject_name: form.subject_name,
          instructor: form.instructor,
        })
        .eq("id", form.id);
      error = updateError;
    } else {
      // INSERT new subject
      const subjectData = {
        subject_code: form.subject_code,
        subject_name: form.subject_name,
        instructor: isTeacher ? profile?.full_name : form.instructor,
      };
      const { error: insertError } = await supabase.from("subjects").insert([subjectData]);
      error = insertError;
    }

    if (error) {
      console.error("❌ Save subject error:", error.message);
      alert("Error saving subject: " + error.message);
    } else {
      console.log("✅ Subject saved successfully");
      setOpen(false);
      setForm({ id: null, subject_code: "", subject_name: "", instructor: "" });
      if (isTeacher) {
        fetchTeacherSubjects(profile?.full_name);
      } else {
        fetchAll();
      }
    }
  }

  // 🔹 Delete subject
  async function remove(id) {
    if (!confirm("Delete subject?")) return;
    const { error } = await supabase.from("subjects").delete().eq("id", id);
    if (error) {
      console.error("❌ Delete subject error:", error.message);
      alert("Error deleting subject: " + error.message);
    } else {
      console.log("✅ Subject deleted:", id);
      if (isTeacher) {
        fetchTeacherSubjects(profile?.full_name);
      } else {
        fetchAll();
      }
    }
  }

  const filteredSubjects = subjects.filter(s =>
    s.subject_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.subject_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.instructor?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-600 rounded-lg flex items-center justify-center text-white text-xl font-bold">
                📚
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {isTeacher ? "My Subjects" : "Subject Management"}
                </h1>
                <p className="text-gray-600 text-sm">
                  {isTeacher ? "Manage subjects you teach" : "Organize and manage course subjects"}
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => navigate(isAdmin ? "/admin" : "/teacher")}
                className="w-full sm:w-auto px-5 py-2.5 bg-gray-600 text-white font-semibold rounded-lg hover:bg-gray-700 transition-all"
              >
                ← Back
              </button>
              {(isAdmin || isTeacher) && (
                <button
                  onClick={() => {
                    setForm({ 
                      id: null, 
                      subject_code: "", 
                      subject_name: "", 
                      instructor: isTeacher ? profile?.full_name || "" : "" 
                    });
                    setOpen(true);
                  }}
                  className="w-full sm:w-auto px-5 py-2.5 bg-green-600 text-white font-semibold rounded-lg shadow-sm hover:bg-green-700 active:bg-green-800 transition-all"
                >
                  + Add Subject
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium mb-1">Total Subjects</p>
                <p className="text-2xl font-bold text-gray-900">{subjects.length}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center text-2xl">
                📚
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium mb-1">Instructors</p>
                <p className="text-2xl font-bold text-gray-900">
                  {new Set(subjects.map(s => s.instructor).filter(Boolean)).size}
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center text-2xl">
                👨‍🏫
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium mb-1">Filtered Results</p>
                <p className="text-2xl font-bold text-gray-900">{filteredSubjects.length}</p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center text-2xl">
                🔍
              </div>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-5">
          <div className="relative">
            <input
              type="text"
              placeholder="Search by code, name, or instructor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:border-green-600 focus:ring-2 focus:ring-green-200 outline-none transition-all text-gray-900"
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

        {/* Subjects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredSubjects.length === 0 ? (
            <div className="col-span-full bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
              <div className="text-5xl mb-4">🔭</div>
              <p className="text-gray-900 text-lg font-semibold">No subjects found</p>
              <p className="text-gray-600 text-sm">Try adjusting your search or add a new subject</p>
            </div>
          ) : (
            filteredSubjects.map((s) => (
              <div
                key={s.id}
                className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-all"
              >
                {/* Card Header */}
                <div className="bg-green-600 p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center text-xl">
                      📖
                    </div>
                    <span className="px-3 py-1 bg-white rounded-md text-green-700 font-semibold text-sm">
                      {s.subject_code}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white leading-tight">
                    {s.subject_name}
                  </h3>
                </div>

                {/* Card Body */}
                <div className="p-5">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-9 h-9 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                      {s.instructor?.[0]?.toUpperCase() || '?'}
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 font-semibold">INSTRUCTOR</p>
                      <p className="text-gray-900 font-medium">
                        {s.instructor || 'Not assigned'}
                      </p>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setForm(s);
                        setOpen(true);
                      }}
                      className="flex-1 px-4 py-2 bg-green-600 text-white rounded-md font-medium hover:bg-green-700 active:bg-green-800 transition-all text-sm"
                    >
                      ✏️ Edit
                    </button>
                    {isAdmin && (
                      <button
                        onClick={() => remove(s.id)}
                        className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md font-medium hover:bg-red-700 active:bg-red-800 transition-all text-sm"
                      >
                        🗑️ Delete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Modal */}
      {open && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            {/* Modal Header */}
            <div className="bg-green-600 px-6 py-4 rounded-t-lg">
              <h2 className="text-xl font-bold text-white">
                {form.id ? "✏️ Edit Subject" : "➕ Add New Subject"}
              </h2>
            </div>

            {/* Modal Body */}
            <form onSubmit={save} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Subject Code *
                </label>
                <input
                  placeholder="e.g., CS101"
                  value={form.subject_code}
                  onChange={(e) => setForm({ ...form, subject_code: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:border-green-600 focus:ring-2 focus:ring-green-200 outline-none transition-all text-gray-900"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Subject Name *
                </label>
                <input
                  placeholder="e.g., Computer Science 101"
                  value={form.subject_name}
                  onChange={(e) => setForm({ ...form, subject_name: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:border-green-600 focus:ring-2 focus:ring-green-200 outline-none transition-all text-gray-900"
                  required
                />
              </div>

              {isAdmin && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Instructor
                  </label>
                  <input
                    placeholder="Enter instructor name"
                    value={form.instructor}
                    onChange={(e) => setForm({ ...form, instructor: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:border-green-600 focus:ring-2 focus:ring-green-200 outline-none transition-all text-gray-900"
                  />
                </div>
              )}
              {isTeacher && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Instructor
                  </label>
                  <input
                    type="text"
                    value={profile?.full_name || ""}
                    disabled
                    className="w-full px-4 py-2.5 bg-gray-100 border border-gray-300 rounded-lg text-gray-600 cursor-not-allowed"
                  />
                  <p className="text-xs text-gray-500 mt-1">This subject will be assigned to you</p>
                </div>
              )}

              {/* Modal Actions */}
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex-1 px-6 py-2.5 bg-gray-200 text-gray-700 font-semibold rounded-lg hover:bg-gray-300 active:bg-gray-400 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-2.5 bg-green-600 text-white font-semibold rounded-lg shadow-sm hover:bg-green-700 active:bg-green-800 transition-all"
                >
                  {form.id ? 'Update' : 'Add'} Subject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}