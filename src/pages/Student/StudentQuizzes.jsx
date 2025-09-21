import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabaseClient';

const StudentQuizzes = ({ studentProfile, onStartQuiz }) => {
  const [quizzes, setQuizzes] = useState([]);
  const [quizResults, setQuizResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (studentProfile) {
      fetchQuizzesAndResults();
    }
  }, [studentProfile]);

  const fetchQuizzesAndResults = async () => {
    try {
      setLoading(true);
      
      // Fetch all available quizzes with their questions
      const { data: quizzesData, error: quizzesError } = await supabase
        .from('quizzes')
        .select(`
          *,
          questions (*)
        `)
        .order('created_at', { ascending: false });

      if (quizzesError) {
        throw quizzesError;
      }

      // Fetch student's quiz results
      const { data: resultsData, error: resultsError } = await supabase
        .from('quiz_results')
        .select('*')
        .eq('student_id', studentProfile.id); // Use the UUID, not student_id number

      if (resultsError) {
        throw resultsError;
      }

      setQuizzes(quizzesData || []);
      setQuizResults(resultsData || []);
    } catch (err) {
      console.error('Error fetching quizzes:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getQuizResult = (quizId) => {
    return quizResults.find(result => result.quiz_id === quizId);
  };

  const handleStartQuiz = (quiz) => {
    if (quiz.questions && quiz.questions.length > 0) {
      onStartQuiz(quiz);
    }
  };

  if (loading) {
    return <div className="section-loading">Loading available quizzes...</div>;
  }

  if (error) {
    return <div className="section-error">Error loading quizzes: {error}</div>;
  }

  if (quizzes.length === 0) {
    return (
      <div className="no-data">
        <p>No quizzes are currently available.</p>
        <p>Check back later for new assignments from your teachers.</p>
      </div>
    );
  }

  return (
    <div className="quizzes-container">
      <div className="quizzes-grid">
        {quizzes.map((quiz) => {
          const result = getQuizResult(quiz.id);
          const isCompleted = !!result;
          const hasQuestions = quiz.questions && quiz.questions.length > 0;
          
          return (
            <div key={quiz.id} className={`quiz-card ${isCompleted ? 'completed' : 'available'}`}>
              <div className="quiz-header">
                <h3 className="quiz-title">
                  Quiz - Level {quiz.difficulty}
                </h3>
                {isCompleted && (
                  <span className="completion-badge">Completed</span>
                )}
              </div>
              
              <div className="quiz-info">
                <div className="quiz-details">
                  <span className="question-count">
                    {hasQuestions ? quiz.questions.length : 0} Questions
                  </span>
                  <span className="quiz-difficulty">
                    Difficulty: {quiz.difficulty}/5
                  </span>
                </div>
                
                {isCompleted && (
                  <div className="quiz-results">
                    <div className="score-display">
                      <span className="score">{result.score}/{result.max_score}</span>
                      <span className="percentage">
                        ({((result.score / result.max_score) * 100).toFixed(1)}%)
                      </span>
                    </div>
                    <div className="completion-date">
                      Completed: {new Date(result.taken_at).toLocaleDateString()}
                    </div>
                  </div>
                )}
              </div>
              
              <div className="quiz-actions">
                {!hasQuestions ? (
                  <button className="quiz-btn disabled" disabled>
                    No Questions Available
                  </button>
                ) : isCompleted ? (
                  <button 
                    className="quiz-btn retake"
                    onClick={() => handleStartQuiz(quiz)}
                  >
                    Retake Quiz
                  </button>
                ) : (
                  <button 
                    className="quiz-btn start"
                    onClick={() => handleStartQuiz(quiz)}
                  >
                    Start Quiz
                  </button>
                )}
              </div>
              
              <div className="quiz-footer">
                <span className="created-date">
                  Created: {new Date(quiz.created_at).toLocaleDateString()}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default StudentQuizzes;