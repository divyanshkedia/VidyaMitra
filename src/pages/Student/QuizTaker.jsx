import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabaseClient';

const QuizTaker = ({ quiz, studentProfile, onExit }) => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(null);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [score, setScore] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const questions = quiz.questions || [];
  const currentQuestion = questions[currentQuestionIndex];
  const totalQuestions = questions.length;

  // Set timer (e.g., 2 minutes per question)
  useEffect(() => {
    const timePerQuestion = 2 * 60; // 2 minutes per question in seconds
    const totalTime = totalQuestions * timePerQuestion;
    setTimeLeft(totalTime);

    const timer = setInterval(() => {
      setTimeLeft((prevTime) => {
        if (prevTime <= 1) {
          handleSubmitQuiz(true); // Auto-submit when time runs out
          return 0;
        }
        return prevTime - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [totalQuestions]);

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const handleAnswerSelect = (selectedOption) => {
    setAnswers({
      ...answers,
      [currentQuestion.id]: selectedOption
    });
  };

  const goToNextQuestion = () => {
    if (currentQuestionIndex < totalQuestions - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const goToPreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const calculateScore = () => {
    let correctAnswers = 0;
    questions.forEach((question) => {
      if (answers[question.id] === question.correct_answer) {
        correctAnswers++;
      }
    });
    return correctAnswers;
  };

  const handleSubmitQuiz = async (isAutoSubmit = false) => {
    if (submitting) return;
    
    if (!isAutoSubmit) {
      const confirmSubmit = window.confirm(
        'Are you sure you want to submit your quiz? You cannot change your answers after submission.'
      );
      if (!confirmSubmit) return;
    }

    setSubmitting(true);
    const finalScore = calculateScore();
    setScore(finalScore);

    try {
      // Save quiz result to database
      const { error } = await supabase
        .from('quiz_results')
        .insert({
          quiz_id: quiz.id,
          student_id: studentProfile.id, // Use the UUID instead of student_id number
          answers: JSON.stringify(answers),
          score: finalScore,
          max_score: totalQuestions,
        });

      if (error) {
        console.error('Error saving quiz result:', error);
        alert('Error saving your quiz result. Please contact your teacher.');
      }

      setQuizCompleted(true);
    } catch (error) {
      console.error('Error submitting quiz:', error);
      alert('Error submitting quiz. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const parseOptions = (optionsString) => {
    try {
      return JSON.parse(optionsString);
    } catch {
      return [];
    }
  };

  if (quizCompleted) {
    const percentage = ((score / totalQuestions) * 100).toFixed(1);
    
    return (
      <div className="quiz-completion">
        <div className="completion-header">
          <h1>Quiz Completed!</h1>
          <div className="score-display-large">
            <div className="score-circle">
              <span className="score-number">{score}/{totalQuestions}</span>
              <span className="score-percentage">{percentage}%</span>
            </div>
          </div>
        </div>
        
        <div className="completion-details">
          <div className="result-summary">
            <div className="summary-item">
              <span className="label">Correct Answers:</span>
              <span className="value correct">{score}</span>
            </div>
            <div className="summary-item">
              <span className="label">Incorrect Answers:</span>
              <span className="value incorrect">{totalQuestions - score}</span>
            </div>
            <div className="summary-item">
              <span className="label">Total Questions:</span>
              <span className="value">{totalQuestions}</span>
            </div>
          </div>
          
          <div className="performance-message">
            {percentage >= 80 ? (
              <p className="excellent">Excellent work! You've mastered this topic.</p>
            ) : percentage >= 60 ? (
              <p className="good">Good job! Keep practicing to improve further.</p>
            ) : (
              <p className="needs-improvement">Keep studying and try again. You'll do better next time!</p>
            )}
          </div>
        </div>
        
        <button className="btn return-btn" onClick={onExit}>
          Return to Dashboard
        </button>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="quiz-error">
        <h2>No Questions Available</h2>
        <p>This quiz doesn't have any questions yet.</p>
        <button className="btn" onClick={onExit}>
          Return to Dashboard
        </button>
      </div>
    );
  }

  const options = parseOptions(currentQuestion.options);

  return (
    <div className="quiz-taker">
      <div className="quiz-header">
        <div className="quiz-info">
          <h1>Quiz - Level {quiz.difficulty}</h1>
          <div className="quiz-meta">
            <span>Question {currentQuestionIndex + 1} of {totalQuestions}</span>
            <span className="timer">Time: {formatTime(timeLeft)}</span>
          </div>
        </div>
        <button className="exit-btn" onClick={onExit}>Exit Quiz</button>
      </div>

      <div className="quiz-progress">
        <div 
          className="progress-bar"
          style={{ width: `${((currentQuestionIndex + 1) / totalQuestions) * 100}%` }}
        ></div>
      </div>

      <div className="question-container">
        <div className="question">
          <h2>{currentQuestion.question_text}</h2>
        </div>

        <div className="options">
          {options.map((option, index) => (
            <button
              key={index}
              className={`option-btn ${answers[currentQuestion.id] === option ? 'selected' : ''}`}
              onClick={() => handleAnswerSelect(option)}
            >
              <span className="option-letter">{String.fromCharCode(65 + index)}.</span>
              <span className="option-text">{option}</span>
            </button>
          ))}
        </div>

        <div className="question-navigation">
          <button 
            className="nav-btn prev" 
            onClick={goToPreviousQuestion}
            disabled={currentQuestionIndex === 0}
          >
            Previous
          </button>
          
          <div className="question-indicators">
            {questions.map((_, index) => (
              <button
                key={index}
                className={`indicator ${index === currentQuestionIndex ? 'current' : ''} ${answers[questions[index].id] ? 'answered' : ''}`}
                onClick={() => setCurrentQuestionIndex(index)}
              >
                {index + 1}
              </button>
            ))}
          </div>
          
          {currentQuestionIndex === totalQuestions - 1 ? (
            <button 
              className="nav-btn submit" 
              onClick={() => handleSubmitQuiz()}
              disabled={submitting}
            >
              {submitting ? 'Submitting...' : 'Submit Quiz'}
            </button>
          ) : (
            <button 
              className="nav-btn next" 
              onClick={goToNextQuestion}
            >
              Next
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default QuizTaker;