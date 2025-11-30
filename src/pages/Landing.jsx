// src/pages/Landing.jsx
import { Link } from "react-router-dom";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 via-purple-600 to-indigo-700">
      {/* Navigation Bar */}
      <nav className="bg-white/10 backdrop-blur-md border-b border-white/20">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-2xl font-bold text-blue-600">
                📚
              </div>
              <h1 className="text-2xl font-bold text-white">Grade Management System</h1>
            </div>
            <div className="flex gap-4">
              <Link
                to="/login"
                className="px-5 py-2 text-white font-semibold hover:text-blue-200 transition-colors"
              >
                Login
              </Link>
              <Link
                to="/signup"
                className="px-5 py-2.5 bg-white text-blue-600 font-semibold rounded-lg hover:bg-blue-50 transition-all"
              >
                Sign Up
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 py-20 text-center">
        <div className="mb-8">
          <h2 className="text-5xl md:text-6xl font-bold text-white mb-6">
            Welcome to Grade Management System
          </h2>
          <p className="text-xl md:text-2xl text-white/90 mb-8 max-w-3xl mx-auto">
            Streamline your academic record management. Track grades, manage students, and monitor performance all in one place.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/signup"
              className="px-8 py-4 bg-white text-blue-600 font-bold rounded-lg hover:bg-blue-50 transition-all text-lg shadow-lg"
            >
              Get Started
            </Link>
            <Link
              to="/login"
              className="px-8 py-4 bg-white/10 backdrop-blur-md text-white font-bold rounded-lg hover:bg-white/20 transition-all text-lg border-2 border-white/30"
            >
              Sign In
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <h3 className="text-3xl font-bold text-white text-center mb-12">Key Features</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white/10 backdrop-blur-md rounded-lg p-6 border border-white/20">
            <div className="text-4xl mb-4">📊</div>
            <h4 className="text-xl font-bold text-white mb-2">Grade Tracking</h4>
            <p className="text-white/80">
              Easily track and manage student grades across all subjects with detailed breakdowns.
            </p>
          </div>
          <div className="bg-white/10 backdrop-blur-md rounded-lg p-6 border border-white/20">
            <div className="text-4xl mb-4">👥</div>
            <h4 className="text-xl font-bold text-white mb-2">Student Management</h4>
            <p className="text-white/80">
              Comprehensive student records with course information and academic history.
            </p>
          </div>
          <div className="bg-white/10 backdrop-blur-md rounded-lg p-6 border border-white/20">
            <div className="text-4xl mb-4">📚</div>
            <h4 className="text-xl font-bold text-white mb-2">Subject Organization</h4>
            <p className="text-white/80">
              Organize subjects, assign instructors, and manage course schedules efficiently.
            </p>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section className="bg-white/5 backdrop-blur-md border-t border-white/20">
        <div className="max-w-7xl mx-auto px-6 py-16">
          <div className="max-w-4xl mx-auto text-center">
            <h3 className="text-3xl font-bold text-white mb-6">About the System</h3>
            <p className="text-lg text-white/90 leading-relaxed mb-8">
              Our Grade Management System is designed to simplify academic record keeping for both administrators and students. 
              Administrators have full access to manage students, subjects, and grades, while students can view their own 
              academic performance and track their progress throughout the semester.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-12">
              <div className="bg-white/10 backdrop-blur-md rounded-lg p-6 border border-white/20">
                <div className="text-3xl mb-3">👑</div>
                <h4 className="text-xl font-bold text-white mb-2">For Administrators</h4>
                <p className="text-white/80 text-sm">
                  Full access to manage all students, subjects, grades, and user accounts. Generate reports and analyze performance data.
                </p>
              </div>
              <div className="bg-white/10 backdrop-blur-md rounded-lg p-6 border border-white/20">
                <div className="text-3xl mb-3">👤</div>
                <h4 className="text-xl font-bold text-white mb-2">For Students</h4>
                <p className="text-white/80 text-sm">
                  View your own grades, track your academic progress, and access your subject information and instructors.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-black/20 backdrop-blur-md border-t border-white/20">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between">
            <p className="text-white/80 text-sm mb-4 md:mb-0">
              © 2025 Grade Management System. All rights reserved.
            </p>
            <div className="flex gap-6">
              <Link to="/login" className="text-white/80 hover:text-white text-sm transition-colors">
                Login
              </Link>
              <Link to="/signup" className="text-white/80 hover:text-white text-sm transition-colors">
                Sign Up
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}