// src/pages/AdminDashboard.jsx
import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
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

    // Check if user is admin
    const { data: profile } = await supabase
      .from("user_profiles")
      .select("role")
      .eq("user_id", user.id)
      .single();

    if (profile?.role !== "admin") {
      navigate("/dashboard");
      return;
    }

    setUser(user);
    fetchUsers();
  }

  async function fetchUsers() {
    setLoading(true);
    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching users:", error);
    } else {
      setUsers(data || []);
    }
    setLoading(false);
  }

  async function updateUserRole(userId, newRole) {
    const { error } = await supabase
      .from("user_profiles")
      .update({ role: newRole })
      .eq("user_id", userId);

    if (error) {
      alert("Failed to update role: " + error.message);
    } else {
      alert("Role updated successfully!");
      fetchUsers();
    }
  }

  async function deleteUser(userId) {
    if (!confirm("Are you sure you want to delete this user?")) return;

    const { error } = await supabase
      .from("user_profiles")
      .delete()
      .eq("user_id", userId);

    if (error) {
      alert("Failed to delete user: " + error.message);
    } else {
      alert("User deleted successfully!");
      fetchUsers();
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    navigate("/login");
  }

  const filteredUsers = users.filter(
    (u) =>
      u.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.role?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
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
                👑 Admin Dashboard
              </h1>
              <p className="text-gray-600 text-sm">
                Welcome, {user?.user_metadata?.full_name || user?.email}
              </p>
            </div>
            <div className="flex gap-3">
              <Link
                to="/profile"
                className="px-5 py-2.5 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 active:bg-purple-800 transition-all"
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
                <p className="text-sm text-gray-600">Manage student records</p>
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
                <p className="text-sm text-gray-600">Manage course subjects</p>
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
        </div>

        {/* User Management Section */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-purple-600 rounded-lg flex items-center justify-center text-white text-xl">
              👥
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">User Management</h2>
              <p className="text-gray-600 text-sm">Manage all registered users</p>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative mb-4">
            <input
              type="text"
              placeholder="Search users by name, email, or role..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:border-purple-600 focus:ring-2 focus:ring-purple-200 outline-none transition-all text-gray-900"
            />
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              🔍
            </span>
            {searchTerm && (
              <button
                onClick={() => setSearchTerm("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            )}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-5">
            <div className="bg-purple-50 rounded-lg p-4">
              <p className="text-purple-600 font-semibold text-sm mb-1">
                Total Users
              </p>
              <p className="text-2xl font-bold text-purple-900">{users.length}</p>
            </div>
            <div className="bg-purple-100 rounded-lg p-4">
              <p className="text-purple-700 font-semibold text-sm mb-1">Admins</p>
              <p className="text-2xl font-bold text-purple-900">
                {users.filter((u) => u.role === "admin").length}
              </p>
            </div>
            <div className="bg-orange-50 rounded-lg p-4">
              <p className="text-orange-600 font-semibold text-sm mb-1">
                Teachers
              </p>
              <p className="text-2xl font-bold text-orange-900">
                {users.filter((u) => u.role === "teacher").length}
              </p>
            </div>
            <div className="bg-green-50 rounded-lg p-4">
              <p className="text-green-600 font-semibold text-sm mb-1">
                Regular Users
              </p>
              <p className="text-2xl font-bold text-green-900">
                {users.filter((u) => u.role === "user").length}
              </p>
            </div>
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-4 py-3 text-left font-semibold text-gray-900">
                    User
                  </th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-900">
                    Email
                  </th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-900">
                    Role
                  </th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-900">
                    Joined
                  </th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-900">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="p-12 text-center">
                      <div className="text-5xl mb-4">🔍</div>
                      <p className="text-gray-900 text-lg font-semibold">
                        No users found
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u, i) => (
                    <tr
                      key={u.user_id}
                      className={`border-b border-gray-200 hover:bg-gray-50 transition-colors ${
                        i % 2 === 0 ? "bg-white" : "bg-gray-50"
                      }`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-purple-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                            {u.full_name?.[0]?.toUpperCase() ||
                              u.email?.[0]?.toUpperCase()}
                          </div>
                          <span className="font-medium text-gray-900">
                            {u.full_name || "N/A"}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-700">{u.email}</td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`px-3 py-1 rounded-full font-semibold text-sm ${
                            u.role === "admin"
                              ? "bg-purple-100 text-purple-800"
                              : u.role === "teacher"
                              ? "bg-orange-100 text-orange-800"
                              : "bg-blue-100 text-blue-800"
                          }`}
                        >
                          {u.role === "admin"
                            ? "👑 Admin"
                            : u.role === "teacher"
                            ? "🎓 Teacher"
                            : "👤 User"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center text-gray-600 text-sm">
                        {new Date(u.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <select
                            value={u.role}
                            onChange={(e) =>
                              updateUserRole(u.user_id, e.target.value)
                            }
                            className="px-3 py-1.5 bg-gray-100 border border-gray-300 rounded-md text-sm font-medium text-gray-900"
                            disabled={u.user_id === user.id}
                          >
                            <option value="user">User</option>
                            <option value="teacher">Teacher</option>
                            <option value="admin">Admin</option>
                          </select>
                          <button
                            onClick={() => deleteUser(u.user_id)}
                            disabled={u.user_id === user.id}
                            className="px-3 py-1.5 bg-red-600 text-white rounded-md font-medium hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                          >
                            🗑️
                          </button>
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
    </div>
  );
}