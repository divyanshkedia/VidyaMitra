import React, { useState } from "react";
import { supabase } from "../../supabaseClient";
import "./Teacher.css"; // Use the same CSS as the dashboard

const StudentAnalytics = () => {
  const [email, setEmail] = useState("");
  const [student, setStudent] = useState(null);
  const [subjectPerformance, setSubjectPerformance] = useState([]);
  const [topicPerformance, setTopicPerformance] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSearch = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setStudent(null);
    setSubjectPerformance([]);
    setTopicPerformance([]);

    try {
      // 1. Find the student's profile by email
      // You must have an 'email' column in your 'profiles' table for this to work
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("id, full_name, email") // Select email too
        .eq("email", email)
        .eq("role", "student")
        .single();

      if (profileError || !profile) {
        throw new Error("Student not found or is not a student.");
      }
      setStudent(profile);

      // 2. Fetch subject performance from the view
      const { data: subjectData, error: subjectError } = await supabase
        .from("student_subject_performance")
        .select("*, subjects(name)")
        .eq("student_id", profile.id);

      if (subjectError) throw subjectError;
      setSubjectPerformance(subjectData);

      // 3. Fetch topic performance from the view
      const { data: topicData, error: topicError } = await supabase
        .from("student_topic_performance")
        .select("*, topics(name, subjects(name))")
        .eq("student_id", profile.id);

      if (topicError) throw topicError;
      setTopicPerformance(topicData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-layout">
      <form
        onSubmit={handleSearch}
        className="form-group"
        style={{ gap: "10px" }}
      >
        <label htmlFor="studentEmail">Student Email</label>
        <input
          id="studentEmail"
          type="email"
          placeholder="student@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <button type="submit" className="btn" disabled={loading}>
          {loading ? "Searching..." : "Search"}
        </button>
      </form>

      {error && <p className="form-message error">{error}</p>}

      {student && (
        <div className="analytics-results" style={{ marginTop: "20px" }}>
          <h4 style={{ marginBottom: "10px" }}>
            Results for: {student.full_name || student.email}
          </h4>

          <h5
            className="section-title"
            style={{ fontSize: "1rem", marginTop: "1rem" }}
          >
            Subject Performance
          </h5>
          {subjectPerformance.length > 0 ? (
            <ul>
              {subjectPerformance.map((s) => (
                <li key={s.subject_id}>
                  <strong>{s.subjects.name}:</strong>
                  {s.is_fast_learner_subject && (
                    <span style={{ color: "green" }}> Fast Learner</span>
                  )}
                  {s.is_slow_learner_subject && (
                    <span style={{ color: "red" }}> Slow Learner</span>
                  )}
                  {!s.is_fast_learner_subject && !s.is_slow_learner_subject && (
                    <span> Average</span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p>No subject analytics yet.</p>
          )}

          <h5
            className="section-title"
            style={{ fontSize: "1rem", marginTop: "1rem" }}
          >
            Topic Performance
          </h5>
          {topicPerformance.length > 0 ? (
            <ul>
              {topicPerformance.map((t) => (
                <li key={t.topic_id}>
                  <strong>
                    {t.topics.subjects.name} - {t.topics.name}:
                  </strong>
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
            <p>No topic analytics yet.</p>
          )}
        </div>
      )}
    </div>
  );
};

export default StudentAnalytics;

