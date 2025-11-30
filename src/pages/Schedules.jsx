// src/pages/Schedules.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

export default function Schedules() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    id: null,
    subject_id: "",
    day_of_week: "Monday",
    start_time: "",
    end_time: "",
    room: "",
    instructor: "",
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isTeacher, setIsTeacher] = useState(false);

  const daysOfWeek = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];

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
      fetchSubjects();
      fetchSchedules();
    } else if (profile?.role === "teacher") {
      setIsTeacher(true);
      fetchTeacherSubjects(profile.full_name);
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
      setSubjects(teacherSubjects);
      fetchTeacherSchedules(teacherSubjects.map(s => s.id));
    }
  }

  async function fetchTeacherSchedules(subjectIds) {
    if (subjectIds.length === 0) {
      setSchedules([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const { data, error } = await supabase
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

    if (error) {
      console.error("Error fetching schedules:", error);
      setSchedules([]);
    } else {
      setSchedules(data || []);
    }
    setLoading(false);
  }

  async function fetchSubjects() {
    const { data, error } = await supabase.from("subjects").select("*").order("subject_name");
    if (error) console.error(error);
    else setSubjects(data || []);
  }

  async function fetchSchedules() {
    setLoading(true);
    const { data, error } = await supabase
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
      .order("day_of_week", { ascending: true })
      .order("start_time", { ascending: true });

    if (error) {
      console.error("Error fetching schedules:", error);
      setSchedules([]);
    } else {
      setSchedules(data || []);
    }
    setLoading(false);
  }

  async function fetchSubjects() {
    const { data, error } = await supabase.from("subjects").select("*").order("subject_name");
    if (error) console.error(error);
    else setSubjects(data || []);
  }

  async function save(e) {
    e?.preventDefault();

    if (!form.subject_id || !form.start_time || !form.end_time) {
      alert("Please fill in all required fields");
      return;
    }

    try {
      const scheduleData = {
        subject_id: form.subject_id,
        day_of_week: form.day_of_week,
        start_time: form.start_time,
        end_time: form.end_time,
        room: form.room || null,
        instructor: isTeacher ? profile?.full_name : (form.instructor || null),
      };

      if (form.id) {
        await supabase.from("schedules").update(scheduleData).eq("id", form.id);
      } else {
        await supabase.from("schedules").insert([scheduleData]);
      }

      setModalOpen(false);
      setForm({
        id: null,
        subject_id: "",
        day_of_week: "Monday",
        start_time: "",
        end_time: "",
        room: "",
        instructor: "",
      });
      
      if (isTeacher) {
        fetchTeacherSchedules(subjects.map(s => s.id));
      } else {
        fetchSchedules();
      }
    } catch (err) {
      console.error(err);
      alert("Save failed");
    }
  }

  async function remove(id) {
    if (!confirm("Delete this schedule?")) return;
    await supabase.from("schedules").delete().eq("id", id);
    fetchSchedules();
  }

  function openEdit(s) {
    setForm({
      id: s.id,
      subject_id: s.subject_id,
      day_of_week: s.day_of_week,
      start_time: s.start_time?.substring(0, 5) || "",
      end_time: s.end_time?.substring(0, 5) || "",
      room: s.room || "",
      instructor: s.instructor || "",
    });
    setModalOpen(true);
  }

  const filteredSchedules = schedules.filter(
    (s) =>
      s.subjects?.subject_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.subjects?.subject_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.day_of_week?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.room?.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
        {/* Header Section */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-600 rounded-lg flex items-center justify-center text-white text-xl font-bold">
                📅
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {isTeacher ? "My Class Schedules" : "Schedule Management"}
                </h1>
                <p className="text-gray-600 text-sm">
                  {isTeacher ? "Manage schedules for your subjects" : "Manage class schedules for subjects"}
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => navigate(isAdmin ? "/admin" : "/teacher")}
                className="px-5 py-2.5 bg-gray-600 text-white font-semibold rounded-lg hover:bg-gray-700 transition-all"
              >
                ← Back
              </button>
              {(isAdmin || isTeacher) && (
                <button
                  onClick={() => {
                    setForm({
                      id: null,
                      subject_id: "",
                      day_of_week: "Monday",
                      start_time: "",
                      end_time: "",
                      room: "",
                      instructor: isTeacher ? profile?.full_name || "" : "",
                    });
                    setModalOpen(true);
                  }}
                  className="px-5 py-2.5 bg-orange-600 text-white font-semibold rounded-lg shadow-sm hover:bg-orange-700 active:bg-orange-800 transition-all"
                >
                  + Add Schedule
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
                <p className="text-gray-600 text-sm font-medium mb-1">Total Schedules</p>
                <p className="text-2xl font-bold text-gray-900">{schedules.length}</p>
              </div>
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center text-2xl">
                📅
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium mb-1">Subjects Scheduled</p>
                <p className="text-2xl font-bold text-gray-900">
                  {new Set(schedules.map((s) => s.subject_id).filter(Boolean)).size}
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
                <p className="text-2xl font-bold text-gray-900">{filteredSchedules.length}</p>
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
              placeholder="Search by subject, day, or room..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:border-orange-600 focus:ring-2 focus:ring-orange-200 outline-none transition-all text-gray-900"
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

        {/* Schedules Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-4 py-3 text-left font-semibold text-gray-900">Day</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-900">Subject</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-900">Time</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-900">Room</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-900">Instructor</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-900 w-48">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSchedules.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="p-12 text-center">
                      <div className="text-5xl mb-4">🔭</div>
                      <p className="text-gray-900 text-lg font-semibold">No schedules found</p>
                      <p className="text-gray-600 text-sm">Try adjusting your search or add a new schedule</p>
                    </td>
                  </tr>
                ) : (
                  filteredSchedules.map((s, i) => (
                    <tr
                      key={s.id}
                      className={`border-b border-gray-200 hover:bg-gray-50 transition-colors ${
                        i % 2 === 0 ? "bg-white" : "bg-gray-50"
                      }`}
                    >
                      <td className="px-4 py-3">
                        <span className="px-3 py-1 bg-orange-100 text-orange-800 rounded-md font-semibold text-sm">
                          {s.day_of_week}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-medium text-gray-900">
                            {s.subjects?.subject_name || "N/A"}
                          </p>
                          <p className="text-sm text-gray-500">{s.subjects?.subject_code}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="font-medium text-gray-900">
                          {s.start_time?.substring(0, 5)} - {s.end_time?.substring(0, 5)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-gray-700">{s.room || "—"}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-gray-700">
                          {s.instructor || s.subjects?.instructor || "—"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          {(isAdmin || isTeacher) && (
                            <>
                              <button
                                onClick={() => openEdit(s)}
                                className="px-4 py-1.5 bg-green-600 text-white rounded-md font-medium hover:bg-green-700 active:bg-green-800 transition-all text-sm"
                              >
                                ✏️ Edit
                              </button>
                              {isAdmin && (
                                <button
                                  onClick={() => remove(s.id)}
                                  className="px-4 py-1.5 bg-red-600 text-white rounded-md font-medium hover:bg-red-700 active:bg-red-800 transition-all text-sm"
                                >
                                  🗑️ Delete
                                </button>
                              )}
                            </>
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
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            {/* Modal Header */}
            <div className="bg-orange-600 px-6 py-4 rounded-t-lg">
              <h2 className="text-xl font-bold text-white">
                {form.id ? "✏️ Edit Schedule" : "➕ Add New Schedule"}
              </h2>
            </div>

            {/* Modal Body */}
            <form onSubmit={save} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Subject *
                </label>
                <select
                  required
                  value={form.subject_id}
                  onChange={(e) => setForm({ ...form, subject_id: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:border-orange-600 focus:ring-2 focus:ring-orange-200 outline-none transition-all text-gray-900"
                  disabled={isTeacher && subjects.length === 0}
                >
                  <option value="">Select a subject...</option>
                  {subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.subject_code} - {subject.subject_name}
                    </option>
                  ))}
                </select>
                {isTeacher && subjects.length === 0 && (
                  <p className="text-xs text-red-500 mt-1">
                    No subjects assigned to you. Contact admin to assign subjects.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Day of Week *
                </label>
                <select
                  required
                  value={form.day_of_week}
                  onChange={(e) => setForm({ ...form, day_of_week: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:border-orange-600 focus:ring-2 focus:ring-orange-200 outline-none transition-all text-gray-900"
                >
                  {daysOfWeek.map((day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Start Time *
                  </label>
                  <input
                    type="time"
                    required
                    value={form.start_time}
                    onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:border-orange-600 focus:ring-2 focus:ring-orange-200 outline-none transition-all text-gray-900"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    End Time *
                  </label>
                  <input
                    type="time"
                    required
                    value={form.end_time}
                    onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:border-orange-600 focus:ring-2 focus:ring-orange-200 outline-none transition-all text-gray-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Room</label>
                <input
                  placeholder="e.g., Room 101"
                  value={form.room}
                  onChange={(e) => setForm({ ...form, room: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:border-orange-600 focus:ring-2 focus:ring-orange-200 outline-none transition-all text-gray-900"
                />
              </div>

              {isAdmin && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Instructor</label>
                  <input
                    placeholder="Enter instructor name"
                    value={form.instructor}
                    onChange={(e) => setForm({ ...form, instructor: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:border-orange-600 focus:ring-2 focus:ring-orange-200 outline-none transition-all text-gray-900"
                  />
                </div>
              )}
              {isTeacher && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Instructor</label>
                  <input
                    type="text"
                    value={profile?.full_name || ""}
                    disabled
                    className="w-full px-4 py-2.5 bg-gray-100 border border-gray-300 rounded-lg text-gray-600 cursor-not-allowed"
                  />
                  <p className="text-xs text-gray-500 mt-1">This schedule will be assigned to you</p>
                </div>
              )}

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
                  className="flex-1 px-6 py-2.5 bg-orange-600 text-white font-semibold rounded-lg shadow-sm hover:bg-orange-700 active:bg-orange-800 transition-all"
                >
                  {form.id ? "Update" : "Add"} Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

