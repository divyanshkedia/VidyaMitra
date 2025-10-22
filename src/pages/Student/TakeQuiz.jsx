import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "../../supabaseClient";
import "./Student.css"; // You'll need to create this CSS file

const TakeQuiz = () => {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // { question_id: "selected_answer" }
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchQuiz = async () => {
      setLoading(true);
      try {
        // 1. Fetch quiz details
        const { data: quizData, error: quizError } = await supabase
          .from("quizzes")
          .select("id, title, subjects(name)")
          .eq("id", quizId)
          .single();
        if (quizError) throw quizError;
        setQuiz(quizData);

        // 2. Fetch quiz questions
        const { data: questionData, error: qError } = await supabase
          .from("quiz_questions")
          .select("questions(*, topics(id, name))") // Get topic info too!
          .eq("quiz_id", quizId);
        if (qError) throw qError;

        const fetchedQuestions = questionData.map((q) => q.questions);
        setQuestions(fetchedQuestions);
        // Initialize answers state
        setAnswers(
          fetchedQuestions.reduce((acc, q) => ({ ...acc, [q.id]: null }), {})
        );
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchQuiz();
  }, [quizId]);

  const handleAnswerSelect = (questionId, answer) => {
    setAnswers({ ...answers, [questionId]: answer });
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError("");
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      // 1. Create the 'quiz_results' entry
      let score = 0;
      const answersToInsert = questions.map((q) => {
        const selected = answers[q.id];
        const is_correct = selected === q.correct_answer;
        if (is_correct) score++;
        return {
          // quiz_result_id will be set in step 2
          question_id: q.id,
          student_id: user.id,
          selected_answer: selected,
          is_correct: is_correct,
        };
      });

      const { data: result, error: resultError } = await supabase
        .from("quiz_results")
        .insert({
          quiz_id: quizId,
          student_id: user.id,
          score: score,
          max_score: questions.length,
        })
        .select("id")
        .single();

      if (resultError) throw resultError;
      const newResultId = result.id;

      // 2. Batch insert all 'student_answers'
      const answersWithResultId = answersToInsert.map((ans) => ({
        ...ans,
        quiz_result_id: newResultId,
      }));

      const { error: answersError } = await supabase
        .from("student_answers")
        .insert(answersWithResultId);

      if (answersError) throw answersError;

      // 3. Navigate to the result page
      navigate(`/quiz/result/${newResultId}`);
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  if (loading) return <p>Loading quiz...</p>;
  if (error) return <p className="error-message">{error}</p>;
  if (!quiz || questions.length === 0)
    return <p>Quiz not found or has no questions.</p>;

  const currentQuestion = questions[currentQuestionIndex];
  const selectedAnswer = answers[currentQuestion.id];
  const parsedOptions = JSON.parse(currentQuestion.options);

  return (
    <div
      className="quiz-container"
      style={{
        maxWidth: "800px",
        margin: "2rem auto",
        padding: "2rem",
        border: "1px solid #ccc",
        borderRadius: "8px",
        backgroundColor: "#fff",
      }}
    >
      <h2>{quiz.title}</h2>
      <p>{quiz.subjects.name}</p>
      <hr style={{ margin: "1rem 0" }} />

      <div className="quiz-question">
        <h3 style={{ marginBottom: "0.5rem" }}>
          Question {currentQuestionIndex + 1} of {questions.length}
        </h3>
        <p style={{ fontSize: "1.2rem", fontWeight: 500 }}>
          {currentQuestion.question_text}
        </p>
        <small style={{ color: "#666" }}>
          Topic: {currentQuestion.topics.name}
        </small>

        <div
          className="options-list"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "1rem",
            margin: "1.5rem 0",
          }}
        >
          {parsedOptions.map((option, index) => (
            <button
              key={index}
              className={`option-btn ${
                selectedAnswer === option ? "selected" : ""
              }`}
              onClick={() => handleAnswerSelect(currentQuestion.id, option)}
              style={{
                padding: "1rem",
                border: "1px solid #ccc",
                borderRadius: "5px",
                textAlign: "left",
                backgroundColor:
                  selectedAnswer === option ? "#4f46e5" : "#f9fafb",
                color: selectedAnswer === option ? "white" : "black",
                cursor: "pointer",
              }}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div
        className="quiz-navigation"
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginTop: "2rem",
        }}
      >
        <button
          className="btn"
          onClick={() => setCurrentQuestionIndex((i) => i - 1)}
          disabled={currentQuestionIndex === 0}
        >
          Previous
        </button>

        {currentQuestionIndex < questions.length - 1 ? (
          <button
            className="btn"
            onClick={() => setCurrentQuestionIndex((i) => i + 1)}
          >
            Next
          </button>
        ) : (
          <button
            className="btn"
            onClick={handleSubmit}
            disabled={submitting}
            style={{ backgroundColor: "#10b981" }}
          >
            {submitting ? "Submitting..." : "Finish Quiz"}
          </button>
        )}
      </div>
    </div>
  );
};

export default TakeQuiz;
