import React, { useState, useEffect } from "react";
import { supabase } from "../../supabaseClient";
import "./Teacher.css";

const createQuizUrl = import.meta.env.VITE_SUPABASE_CREATE_QUIZ_URL;

const TeacherQuizCreation = ({ refreshQuizzes }) => {
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [quizTitle, setQuizTitle] = useState("");
  const [topicQuestions, setTopicQuestions] = useState({}); // { topic_id: numQuestions }
  const [newTopicName, setNewTopicName] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", content: "" });

  // Fetch subjects on load
  useEffect(() => {
    const fetchSubjects = async () => {
      const { data, error } = await supabase
        .from("subjects")
        .select("id, name");
      if (data) setSubjects(data);
    };
    fetchSubjects();
  }, []);

  // Fetch topics when subject changes
  useEffect(() => {
    if (!selectedSubject) {
      setTopics([]);
      setTopicQuestions({});
      return;
    }
    const fetchTopics = async () => {
      const { data, error } = await supabase
        .from("topics")
        .select("id, name")
        .eq("subject_id", selectedSubject);
      if (data) {
        setTopics(data);
        // Initialize topicQuestions state
        setTopicQuestions(
          data.reduce((acc, topic) => ({ ...acc, [topic.id]: 0 }), {})
        );
      }
    };
    fetchTopics();
  }, [selectedSubject]);

  const handleAddNewTopic = async () => {
    if (!newTopicName.trim() || !selectedSubject) return;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data: newTopic, error } = await supabase
      .from("topics")
      .insert({
        name: newTopicName,
        subject_id: selectedSubject,
        created_by: user.id,
      })
      .select()
      .single();

    if (error) {
      setMessage({ type: "error", content: error.message });
    } else {
      setTopics([...topics, newTopic]);
      setTopicQuestions({ ...topicQuestions, [newTopic.id]: 0 });
      setNewTopicName("");
      setMessage({ type: "success", content: "Topic added!" });
    }
  };

  const handleTopicQuestionChange = (topicId, num) => {
    setTopicQuestions({
      ...topicQuestions,
      [topicId]: Number(num) < 0 ? 0 : Number(num),
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: "", content: "" });

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();
      if (sessionError || !session) throw new Error("You must be logged in.");

      const topicsToGenerate = Object.entries(topicQuestions)
        .filter(([_, num]) => num > 0)
        .map(([topic_id, numQuestions]) => ({
          topic_id,
          numQuestions,
          difficulty: "medium", // You can add a difficulty dropdown per topic too!
        }));

      if (topicsToGenerate.length === 0) {
        throw new Error("Please select at least one question for a topic.");
      }

      const response = await fetch(createQuizUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          subject_id: selectedSubject,
          title: quizTitle,
          created_by: session.user.id,
          topics: topicsToGenerate,
        }),
      });

      const result = await response.json();
      if (!response.ok || result.error) {
        throw new Error(
          result.error || `Request failed with status ${response.status}`
        );
      }

      setMessage({ type: "success", content: "Quiz created successfully!" });
      // Reset form
      setSelectedSubject("");
      setQuizTitle("");
      setTopics([]);
      setTopicQuestions({});
      if (refreshQuizzes) refreshQuizzes();
    } catch (err) {
      setMessage({ type: "error", content: `Error: ${err.message}` });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="form-layout" onSubmit={handleSubmit}>
      <h3 className="form-title">Create a New Quiz</h3>
      <div className="form-group">
        <label htmlFor="quizTitle">Quiz Title</label>
        <input
          id="quizTitle"
          type="text"
          placeholder="e.g., Midterm 1 Review"
          value={quizTitle}
          onChange={(e) => setQuizTitle(e.target.value)}
          required
          disabled={loading}
        />
      </div>
      <div className="form-group">
        <label htmlFor="quizSubject">Subject</label>
        <select
          id="quizSubject"
          value={selectedSubject}
          onChange={(e) => setSelectedSubject(e.target.value)}
          required
          disabled={loading}
        >
          <option value="">Select a Subject</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {selectedSubject && (
        <>
          <h4
            className="section-title"
            style={{ fontSize: "1.1rem", marginBottom: "1rem" }}
          >
            Topics
          </h4>
          <div className="form-group">
            <label>Add New Topic</label>
            <div style={{ display: "flex", gap: "10px" }}>
              <input
                type="text"
                placeholder="New topic name"
                value={newTopicName}
                onChange={(e) => setNewTopicName(e.target.value)}
              />
              <button type="button" className="btn" onClick={handleAddNewTopic}>
                Add
              </button>
            </div>
          </div>

          <label>Number of Questions per Topic</label>
          {topics.length > 0 ? (
            topics.map((topic) => (
              <div key={topic.id} className="form-group-inline">
                <label htmlFor={`topic-${topic.id}`}>{topic.name}</label>
                <input
                  id={`topic-${topic.id}`}
                  type="number"
                  value={topicQuestions[topic.id] || 0}
                  onChange={(e) =>
                    handleTopicQuestionChange(topic.id, e.target.value)
                  }
                  min={0}
                  max={20}
                  disabled={loading}
                />
              </div>
            ))
          ) : (
            <p>No topics found for this subject. Add one!</p>
          )}
        </>
      )}

      <button
        type="submit"
        className="btn"
        disabled={loading || !selectedSubject || !quizTitle}
      >
        {loading ? "Generating..." : "Generate Quiz"}
      </button>

      {message.content && (
        <p className={`form-message ${message.type}`}>{message.content}</p>
      )}
    </form>
  );
};

export default TeacherQuizCreation;
