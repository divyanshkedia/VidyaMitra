import React, { useState } from "react";
import { supabase } from "../../supabaseClient"; // Make sure this path is correct
import "./Teacher.css"; // Make sure this path is correct

// This component now correctly reads the environment variable you will set
// in your .env.local file.
const createQuizUrl = import.meta.env.VITE_SUPABASE_CREATE_QUIZ_URL;

const TeacherQuizCreation = ({ refreshQuizzes }) => {
  const [subjectId, setSubjectId] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [numQuestions, setNumQuestions] = useState(5);
  
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", content: "" });

  const resetForm = () => {
    setSubjectId("");
    setDifficulty("medium");
    setNumQuestions(5);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // This check will now pass once you configure your .env.local file
    if (!createQuizUrl) {
      setMessage({ type: "error", content: "Quiz creation function is not configured. Please contact support." });
      console.error("VITE_SUPABASE_CREATE_QUIZ_URL is not set in your environment variables.");
      return;
    }

    setLoading(true);
    setMessage({ type: "", content: "" });

    try {
      // FIX 1: Get the session asynchronously first. This is the modern, correct way.
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) throw sessionError;
      if (!session) throw new Error("You must be logged in to create a quiz.");

      const { user } = session;
      const accessToken = session.access_token;

      const response = await fetch(createQuizUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // FIX 2: Pass the correctly awaited access token
          "Authorization": `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          subject_id: subjectId,
          difficulty,
          numQuestions: Number(numQuestions),
          created_by: user?.id, // user is now reliably available from the session
        }),
      });

      const result = await response.json();
      if (!response.ok || result.error) {
        throw new Error(result.error || `Request failed with status ${response.status}`);
      }

      setMessage({ type: "success", content: "Quiz created successfully!" });
      resetForm();

      if (refreshQuizzes) {
        refreshQuizzes();
      }

    } catch (err) {
      setMessage({ type: "error", content: `Error: ${err.message}` });
      console.error("An error occurred during quiz creation:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="form-layout" onSubmit={handleSubmit}>
      <h3 className="form-title">Create a New Quiz</h3>
      <div className="form-group">
        <label htmlFor="quizSubjectId">Subject ID</label>
        <input
          id="quizSubjectId"
          type="text"
          placeholder="e.g., MTH2001"
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
          required
          disabled={loading}
        />
      </div>
      <div className="form-group">
        <label htmlFor="difficulty">Difficulty</label>
        <select
          id="difficulty"
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          disabled={loading}
        >
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>
      </div>
      <div className="form-group">
        <label htmlFor="numQuestions">Number of Questions</label>
        <input
          id="numQuestions"
          type="number"
          value={numQuestions}
          onChange={(e) => setNumQuestions(Number(e.target.value))}
          min={1}
          max={50}
          required
          disabled={loading}
        />
      </div>
      <button type="submit" className="btn" disabled={loading || !subjectId}>
        {loading ? "Creating..." : "Create Quiz"}
      </button>

      {message.content && (
        <p className={`form-message ${message.type}`}>
          {message.content}
        </p>
      )}
    </form>
  );
};

export default TeacherQuizCreation;
