import React from "react";
// We don't need the Teacher.css import if this is a generic component
// import "../pages/Teacher/Teacher.css";

// A more generic style for the card
const cardStyle = {
  border: "1px solid #e2e8f0",
  borderRadius: "0.5rem",
  padding: "1.5rem",
  boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1)",
  backgroundColor: "#fff",
};

const QuizCard = ({ quiz, questionCount, showTakeQuizButton = false }) => {
  return (
    <div className="quiz-card" style={cardStyle}>
      <h3
        className="quiz-title"
        style={{ fontWeight: 600, fontSize: "1.25rem", marginBottom: "0.5rem" }}
      >
        {quiz.title}
      </h3>
      <p className="quiz-subject" style={{ marginBottom: "0.25rem" }}>
        <strong>Subject:</strong> {quiz.subjects?.name || quiz.subject_id}
      </p>
      <p className="quiz-difficulty" style={{ marginBottom: "0.5rem" }}>
        <strong>Difficulty:</strong> {quiz.difficulty || "N/A"}
      </p>
      <p className="quiz-questions-count" style={{ marginBottom: "0.5rem" }}>
        <strong>Questions:</strong> {questionCount}
      </p>

      {showTakeQuizButton && (
        <a
          href={`/quiz/take/${quiz.id}`}
          className="btn"
          style={{
            textDecoration: "none",
            display: "inline-block",
            width: "auto",
            marginTop: "1rem",
          }}
        >
          Take Quiz
        </a>
      )}
    </div>
  );
};

export default QuizCard;
