import React, { useState } from "react";
import { supabase } from "../../supabaseClient";
import "./Teacher.css";

const MarksEntry = () => {
  const [studentId, setStudentId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [examType, setExamType] = useState("MSE");
  const [score, setScore] = useState("");
  const [maxScore, setMaxScore] = useState(100);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", content: "" });

  const resetForm = () => {
    setStudentId("");
    setSubjectId("");
    setScore("");
    setMaxScore(100);
    setExamType("MSE");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: "", content: "" });

    try {
      // FIX: Use modern async method to get the current user
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;

      const { error: insertError } = await supabase.from("marks").insert([
        {
          student_id: studentId,
          subject_id: subjectId,
          exam_type: examType,
          score: Number(score),
          max_score: Number(maxScore),
          recorded_by: user?.id,
        },
      ]);

      if (insertError) {
        throw new Error(insertError.message);
      }

      setMessage({ type: "success", content: "Marks recorded successfully!" });
      resetForm();

    } catch (err) {
      setMessage({ type: "error", content: `Error: ${err.message}` });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="form-layout" onSubmit={handleSubmit}>
      {/* BEST PRACTICE: Use labels for accessibility */}
      <div className="form-group">
        <label htmlFor="studentId">Student ID</label>
        <input
          id="studentId"
          type="text"
          placeholder="e.g., 21BCE0001"
          value={studentId}
          onChange={(e) => setStudentId(e.target.value)}
          required
          disabled={loading}
        />
      </div>
      <div className="form-group">
        <label htmlFor="subjectId">Subject ID</label>
        <input
          id="subjectId"
          type="text"
          placeholder="e.g., CSE3001"
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
          required
          disabled={loading}
        />
      </div>
      <div className="form-group">
        <label htmlFor="examType">Exam Type</label>
        <select id="examType" value={examType} onChange={(e) => setExamType(e.target.value)} disabled={loading}>
          <option value="MSE">Mid-Semester Exam (MSE)</option>
          <option value="ISE">In-Semester Exam (ISE)</option>
          <option value="ESE">End-Semester Exam (ESE)</option>
        </select>
      </div>
      <div className="form-group-inline">
        <div className="form-group">
          <label htmlFor="score">Score</label>
          <input
            id="score"
            type="number"
            placeholder="Score"
            value={score}
            onChange={(e) => setScore(e.target.value)}
            required
            disabled={loading}
            min="0"
          />
        </div>
        <div className="form-group">
          <label htmlFor="maxScore">Max Score</label>
          <input
            id="maxScore"
            type="number"
            placeholder="Max Score"
            value={maxScore}
            onChange={(e) => setMaxScore(e.target.value)}
            disabled={loading}
            min="1"
          />
        </div>
      </div>

      <button className="btn" type="submit" disabled={loading}>
        {loading ? "Submitting..." : "Submit Marks"}
      </button>

      {message.content && (
        <p className={`form-message ${message.type}`}>
          {message.content}
        </p>
      )}
    </form>
  );
};

export default MarksEntry;
