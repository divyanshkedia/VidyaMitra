import React from "react";
import "../pages/Teacher/Teacher.css"; // Adjust path if needed

const QuizCard = ({ quiz }) => {
  // Format the created_at date if it exists
  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return "Invalid Date";
    }
  };

  // Format difficulty to be more readable
  const formatDifficulty = (difficulty) => {
    if (!difficulty) return "N/A";
    return difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
  };

  return (
    <div className="QuizCard">
      <div className="quiz-info">
        <div className="quiz-info-item">
          <span className="quiz-info-label">Subject ID:</span>
          <span className="quiz-info-value">{quiz.subject_id || "N/A"}</span>
        </div>
        
        <div className="quiz-info-item">
          <span className="quiz-info-label">Difficulty:</span>
          <span className="quiz-info-value">{formatDifficulty(quiz.difficulty)}</span>
        </div>
        
        <div className="quiz-info-item">
          <span className="quiz-info-label">Questions:</span>
          <span className="quiz-info-value">
            {quiz.questions ? quiz.questions.length : 0}
          </span>
        </div>
        
        <div className="quiz-info-item">
          <span className="quiz-info-label">Created:</span>
          <span className="quiz-info-value">{formatDate(quiz.created_at)}</span>
        </div>
        
        <div className="quiz-info-item">
          <span className="quiz-info-label">Quiz ID:</span>
          <span className="quiz-info-value">{quiz.id || "N/A"}</span>
        </div>
        
        {quiz.name && (
          <div className="quiz-info-item">
            <span className="quiz-info-label">Name:</span>
            <span className="quiz-info-value">{quiz.name}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default QuizCard;