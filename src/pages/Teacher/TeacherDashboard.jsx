"use client"

import { useEffect, useState, useCallback } from "react"
import { supabase } from "../../supabaseClient"

// Child Components (assumed to be in the same folder)
import MarksEntry from "./MarksEntry"
import ResourceUpload from "./ResourceUpload"
import TeacherQuizCreation from "./TeacherQuizCreation"
import QuizCard from "../../components/QuizCard"

// Import the CSS file
import "./Teacher.css"

/**
 * Renders the options for a single question.
 * This component safely parses the JSON options string to prevent crashes.
 */
const QuestionOptions = ({ options, correctAnswer }) => {
  let parsedOptions = [];
  try {
    if (options) {
      parsedOptions = JSON.parse(options);
    }
  } catch (error) {
    console.error("Failed to parse question options:", error);
    return <p className="error-message">Error displaying options.</p>;
  }

  if (!Array.isArray(parsedOptions) || parsedOptions.length === 0) {
    return null;
  }

  return (
    <div className="question-options">
      {parsedOptions.map((option, index) => (
        <span
          key={index}
          className={`option ${option === correctAnswer ? "correct" : ""}`}
        >
          {String.fromCharCode(65 + index)}) {option}
        </span>
      ))}
    </div>
  );
};


const TeacherDashboard = () => {
  // State Management
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Logout functionality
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

  // Data Fetching Logic
  const fetchQuizzes = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Authentication failed: Please log in again.");
      }

      // ## THE FIX IS HERE ##
      // Instead of naming columns like 'title', we use '*' to select ALL columns
      // from your 'quizzes' table, whatever they are named.
      const { data, error: fetchError } = await supabase
        .from("quizzes")
        .select(`
          *, 
          questions (
            *
          )
        `)
        .eq('created_by', user.id)
        .order("created_at", { ascending: false });

      if (fetchError) {
        throw fetchError;
      }
      
      setQuizzes(data || []);

    } catch (err) {
      console.error("Error in fetchQuizzes:", err);
      setError(err.message || "An unknown error occurred.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Component Lifecycle
  useEffect(() => {
    fetchQuizzes();
  }, [fetchQuizzes]);

  // Conditional Rendering Logic
  const renderQuizContent = () => {
    if (loading) {
      return <div className="loader">Loading Quizzes...</div>;
    }

    if (error) {
      return <p className="error-message">Error: {error}</p>;
    }

    if (quizzes.length === 0) {
      return <p>You have not created any quizzes yet. Use the "Create New Quiz" form to get started.</p>;
    }

    return quizzes.map((quiz) => (
      <div key={quiz.id} className="quiz-with-questions">
        {/* QuizCard will now receive all columns for a quiz (e.g., id, name, subject_id, etc.) */}
        <QuizCard quiz={quiz} /> 
        {quiz.questions && quiz.questions.length > 0 && (
          <div className="quiz-questions">
            <h4>Questions ({quiz.questions.length}):</h4>
            <div className="questions-list">
              {quiz.questions.map((question, index) => (
                <div key={question.id} className="question-item">
                  <p className="question-number">Q{index + 1}:</p>
                  <p className="question-text">{question.question_text}</p>
                  <QuestionOptions
                    options={question.options}
                    correctAnswer={question.correct_answer}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    ));
  };

  // Main Component JSX
  return (
    <div className="teacher-dashboard">
      <div className="dashboard-header-with-logout">
        <h1 className="dashboard-title">Teacher Dashboard</h1>
        <button className="logout-btn" onClick={handleLogout}>
          Logout
        </button>
      </div>
      
      <div className="dashboard-grid">
        <section className="dashboard-section form-card">
          <h2 className="section-title">Create New Quiz</h2>
          <TeacherQuizCreation refreshQuizzes={fetchQuizzes} />
        </section>

        <section className="dashboard-section form-card">
          <h2 className="section-title">Enter Student Marks</h2>
          <MarksEntry />
        </section>

        <section className="dashboard-section form-card">
          <h2 className="section-title">Upload Study Resources</h2>
          <ResourceUpload />
        </section>

        <section className="dashboard-section full-width-section">
          <h2 className="section-title">Recently Created Quizzes</h2>
          <div className="quiz-grid">{renderQuizContent()}</div>
        </section>
      </div>
    </div>
  );
};

export default TeacherDashboard;