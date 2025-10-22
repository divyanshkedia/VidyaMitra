"use client"

import { useEffect, useState, useCallback } from "react"
import { supabase } from "../../supabaseClient"

// Child Components
import MarksEntry from "./MarksEntry"
import ResourceUpload from "./ResourceUpload"
import TeacherQuizCreation from "./TeacherQuizCreation"
import StudentAnalytics from "./StudentAnalytics.jsx" // <-- NEW COMPONENT
import QuizCard from "../../components/QuizCard"

import "./Teacher.css"

// A simple component to render options
const QuestionOptions = ({ options, correctAnswer }) => {
  // Ensure options is an array. If it's a string, try to parse it.
  let parsedOptions = [];
  if (Array.isArray(options)) {
    parsedOptions = options;
  } else if (typeof options === 'string') {
    try {
      parsedOptions = JSON.parse(options);
      if (!Array.isArray(parsedOptions)) {
        parsedOptions = [];
      }
    } catch (e) {
      console.error("Failed to parse options:", options);
      parsedOptions = [];
    }
  }

  return (
    <ul className="question-options">
      {parsedOptions.map((option, index) => (
        <li
          key={index}
          className={`
            option-item 
            ${option === correctAnswer ? "correct" : ""}
          `}
        >
          {option}
        </li>
      ))}
    </ul>
  );
};


const TeacherDashboard = () => {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchQuizzes = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // User auth check is good, but user.id isn't needed for this query anymore
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        throw new Error("Authentication failed: Please log in again.");
      }

      // ## THE FIX IS HERE ##
      const { data, error: fetchError } = await supabase
        .from("quizzes")
        .select(`
          id,
          title,
          created_at,
          difficulty, 
          subject_id,
          subjects ( name ), 
          quiz_questions (
            questions (
              id,
              question_text,
              options,
              correct_answer
            )
          )
        `)
        // .eq('created_by', user.id) // <-- REMOVED THIS LINE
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

  useEffect(() => {
    fetchQuizzes();
  }, [fetchQuizzes]);

  const renderQuizContent = () => {
    if (loading) {
      return <div className="loader">Loading Quizzes...</div>;
    }

    if (error) {
      return <p className="error-message">Error: {error}</p>;
    }

    if (quizzes.length === 0) {
      return <p>You have not created any quizzes yet.</p>;
    }

    return quizzes.map((quiz) => {
      // Extract questions from the join table
      // Filter out any null questions just in case
      const questions = quiz.quiz_questions
        .map(qq => qq.questions)
        .filter(q => q != null); 

      return (
        <div key={quiz.id} className="quiz-with-questions">
          {/* Pass the whole quiz object to QuizCard */}
          <QuizCard 
            quiz={quiz} 
            questionCount={questions.length} 
          /> 
          {questions && questions.length > 0 && (
            <div className="quiz-questions">
              <h4>Questions ({questions.length}):</h4>
              <div className="questions-list">
                {questions.map((question, index) => (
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
      );
    });
  };

  return (
    <div className="teacher-dashboard">
      <h1 className="dashboard-title">Teacher Dashboard</h1>
      <div className="dashboard-grid">
        <section className="dashboard-section form-card">
          <h2 className="section-title">Create New Quiz</h2>
          <TeacherQuizCreation refreshQuizzes={fetchQuizzes} />
        </section>

        {/* NEW SECTION FOR STUDENT ANALYTICS */}
        <section className="dashboard-section form-card">
          <h2 className="section-title">Student Analytics</h2>
          <StudentAnalytics />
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
          <h2 className="section-title">My Quizzes</h2>
          <div className="quiz-grid">{renderQuizContent()}</div>
        </section>
      </div>
    </div>
  );
};

export default TeacherDashboard;
