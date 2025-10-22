import React, { useState, useEffect } from "react";
import { supabase } from "../../supabaseClient";
import QuizCard from "../../components/QuizCard"; // Import the generic QuizCard
import "./Student.css"; // You'll need to create this CSS file

const StudentDashboard = () => {
  const [quizzes, setQuizzes] = useState([]);
  const [performance, setPerformance] = useState([]);
  const [loadingQuizzes, setLoadingQuizzes] = useState(true);
  const [loadingPerformance, setLoadingPerformance] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    // Fetch quizzes
    const fetchQuizzes = async () => {
      setLoadingQuizzes(true);
      const { data, error } = await supabase.from("quizzes").select(`
          id,
          title,
          difficulty,
          subject_id,
          subjects(name),
          quiz_questions(count)
        `);
      // Add .eq('published', true) if you add a 'published' column

      if (error) {
        setError(error.message);
      } else {
        setQuizzes(data);
      }
      setLoadingQuizzes(false);
    };

    // Fetch student's performance
    const fetchPerformance = async () => {
      setLoadingPerformance(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoadingPerformance(false);
        return;
      }

      const { data, error } = await supabase
        .from("student_subject_performance")
        .select("*, subjects(name)")
        .eq("student_id", user.id);

      if (error) {
        setError(error.message);
      } else {
        setPerformance(data);
      }
      setLoadingPerformance(false);
    };

    fetchQuizzes();
    fetchPerformance();
  }, []);

  return (
    <div
      className="student-dashboard"
      style={{
        maxWidth: "1000px",
        margin: "2rem auto",
        padding: "1rem",
        display: "flex",
        flexDirection: "column",
        gap: "2rem",
      }}
    >
      <h1>Student Dashboard</h1>
      {error && <p className="error-message">{error}</p>}

      <section className="dashboard-section">
        <h2>My Performance</h2>
        {loadingPerformance ? (
          <p>Loading performance...</p>
        ) : performance.length > 0 ? (
          <ul>
            {performance.map((s) => (
              <li key={s.subject_id}>
                <strong style={{ fontSize: "1.1rem" }}>
                  {s.subjects.name}:
                </strong>
                {s.is_fast_learner_subject && (
                  <span style={{ color: "green", fontWeight: "600" }}>
                    {" "}
                    Fast Learner
                  </span>
                )}
                {s.is_slow_learner_subject && (
                  <span style={{ color: "red", fontWeight: "600" }}>
                    {" "}
                    Slow Learner
                  </span>
                )}
                {!s.is_fast_learner_subject && !s.is_slow_learner_subject && (
                  <span> Average Learner</span>
                )}
                <span style={{ fontSize: "0.9rem", color: "#666" }}>
                  (Fast in {(s.fast_topic_percentage * 100).toFixed(0)}% of
                  topics)
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p>No analytics yet. Take some quizzes!</p>
        )}
      </section>

      <section className="dashboard-section">
        <h2>Available Quizzes</h2>
        {loadingQuizzes ? (
          <p>Loading quizzes...</p>
        ) : (
          <div
            className="quiz-list"
            style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}
          >
            {quizzes.length > 0 ? (
              quizzes.map((quiz) => (
                <QuizCard
                  key={quiz.id}
                  quiz={quiz}
                  questionCount={quiz.quiz_questions[0]?.count || 0}
                  showTakeQuizButton={true}
                />
              ))
            ) : (
              <p>No quizzes are available right now.</p>
            )}
          </div>
        )}
      </section>
    </div>
  );
};

export default StudentDashboard;
