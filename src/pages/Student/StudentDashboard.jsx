import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabaseClient';
import StudentMarks from './StudentMarks';
import StudentQuizzes from './StudentQuizzes';
import StudentResources from './StudentResources';
import QuizTaker from './QuizTaker';
import './Student.css';

const StudentDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [studentProfile, setStudentProfile] = useState(null);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchStudentProfile();
  }, []);

  const fetchStudentProfile = async () => {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        throw new Error('Authentication required');
      }

      // Get student profile
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profileError) {
        throw profileError;
      }

      setStudentProfile(profile);
    } catch (err) {
      console.error('Error fetching student profile:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const startQuiz = (quiz) => {
    setActiveQuiz(quiz);
  };

  const exitQuiz = () => {
    setActiveQuiz(null);
  };

  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('Error during logout:', error);
      }
      // Redirect will happen automatically due to auth state change
      window.location.href = '/login';
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  if (loading) {
    return <div className="student-dashboard loading">Loading your dashboard...</div>;
  }

  if (error) {
    return <div className="student-dashboard error">Error: {error}</div>;
  }

  // If student is taking a quiz, show quiz interface
  if (activeQuiz) {
    return (
      <QuizTaker 
        quiz={activeQuiz} 
        studentProfile={studentProfile}
        onExit={exitQuiz}
      />
    );
  }

  return (
    <div className="student-dashboard">
      <header className="dashboard-header">
        <div className="header-content">
          <div className="header-text">
            <h1>Student Dashboard</h1>
            {studentProfile && (
              <p className="welcome-message">
                Welcome back, Student ID: {studentProfile.student_id}
              </p>
            )}
          </div>
          <button className="logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <div className="dashboard-content">
        <section className="dashboard-section marks-section">
          <h2 className="section-title">My Marks</h2>
          <StudentMarks studentProfile={studentProfile} />
        </section>

        <section className="dashboard-section quizzes-section">
          <h2 className="section-title">Available Quizzes</h2>
          <StudentQuizzes 
            studentProfile={studentProfile} 
            onStartQuiz={startQuiz}
          />
        </section>

        <section className="dashboard-section resources-section">
          <h2 className="section-title">Study Resources</h2>
          <StudentResources studentProfile={studentProfile} />
        </section>
      </div>
    </div>
  );
};

export default StudentDashboard;