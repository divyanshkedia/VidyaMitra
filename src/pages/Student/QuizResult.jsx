import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "../../supabaseClient";
import "./Student.css";

const QuizResult = () => {
  const { resultId } = useParams();
  const [result, setResult] = useState(null);
  const [topicPerformance, setTopicPerformance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchResult = async () => {
      setLoading(true);
      try {
        // 1. Fetch the quiz result
        const { data: resultData, error: resultError } = await supabase
          .from("quiz_results")
          .select("*, quizzes(title)")
          .eq("id", resultId)
          .single();
        if (resultError) throw resultError;
        setResult(resultData);

        // 2. Fetch the student's answers for this result
        const { data: answersData, error: answersError } = await supabase
          .from("student_answers")
          .select("questions(topic_id)")
          .eq("quiz_result_id", resultId);
        if (answersError) throw answersError;

        // Get unique topic IDs from this quiz
        const topicIds = [
          ...new Set(answersData.map((a) => a.questions.topic_id)),
        ];

        // 3. Fetch topic performance *just* for the topics in this quiz
        const {
          data: { user },
        } = await supabase.auth.getUser();
        const { data: perfData, error: perfError } = await supabase
          .from("student_topic_performance")
          .select("*, topics(name)")
          .eq("student_id", user.id)
          .in("topic_id", topicIds);

        if (perfError) throw perfError;
        setTopicPerformance(perfData);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchResult();
  }, [resultId]);

  if (loading) return <p>Loading results...</p>;
  if (error) return <p className="error-message">{error}</p>;
  if (!result) return <p>Result not found.</p>;

  return (
    <div
      className="result-container"
      style={{
        maxWidth: "800px",
        margin: "2rem auto",
        padding: "2rem",
        border: "1px solid #ccc",
        borderRadius: "8px",
        backgroundColor: "#fff",
      }}
    >
      <h1>Quiz Result: {result.quizzes.title}</h1>
      <p style={{ fontSize: "2rem", fontWeight: 700, margin: "1rem 0" }}>
        Your Score: {result.score} / {result.max_score}
      </p>

      <h3 style={{ marginTop: "2rem" }}>Performance in This Quiz's Topics</h3>
      {topicPerformance.length > 0 ? (
        <ul>
          {topicPerformance.map((t) => (
            <li key={t.topic_id}>
              <strong>{t.topics.name}:</strong>
              {t.is_fast_learner && (
                <span style={{ color: "green" }}> Fast Learner</span>
              )}
              {t.is_slow_learner && (
                <span style={{ color: "red" }}> Slow Learner</span>
              )}
              {!t.is_fast_learner && !t.is_slow_learner && (
                <span> Average</span>
              )}
              <span style={{ fontSize: "0.8rem", color: "#666" }}>
                {" "}
                ({(t.correct_percentage * 100).toFixed(0)}%)
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p>Loading topic performance...</p>
      )}

      <Link
        to="/student"
        className="btn"
        style={{
          textDecoration: "none",
          display: "inline-block",
          width: "auto",
          marginTop: "2rem",
        }}
      >
        Back to Dashboard
      </Link>
    </div>
  );
};

export default QuizResult;
