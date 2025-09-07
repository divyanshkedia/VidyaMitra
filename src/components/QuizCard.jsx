import React from "react";
import "../pages/Teacher/Teacher.css";

const QuizCard = ({ quiz }) => {
  return (
    <div className="quiz-card border rounded p-4 shadow-sm">
      <h3 className="quiz-title font-semibold text-lg mb-2">{quiz.title}</h3>
      <p className="quiz-subject mb-1">
        <strong>Subject ID:</strong> {quiz.subject_id}
      </p>
      <p className="quiz-difficulty mb-2">
        <strong>Difficulty:</strong> {quiz.prompt?.difficulty || "N/A"}
      </p>
      <p className="quiz-questions-count mb-2">
        <strong>Questions:</strong>{" "}
        {quiz.questions ? quiz.questions.length : 0}
      </p>
      <p className="quiz-created-by text-sm text-gray-600">
        <strong>Created By:</strong> {quiz.created_by}
      </p>
    </div>
  );
};

export default QuizCard;
