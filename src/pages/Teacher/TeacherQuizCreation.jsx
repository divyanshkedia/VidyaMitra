import React, { useState, useEffect } from "react";
import { supabase } from "../../supabaseClient";
import "./Teacher.css";

const createQuizUrl = import.meta.env.VITE_SUPABASE_CREATE_QUIZ_URL;

const TeacherQuizCreation = ({ refreshQuizzes }) => {
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [newSubjectName, setNewSubjectName] = useState("");
  const [isCreatingSubject, setIsCreatingSubject] = useState(false);
  const [quizTitle, setQuizTitle] = useState("");
  const [topicQuestions, setTopicQuestions] = useState({}); // { topic_id: numQuestions }
  const [newTopicName, setNewTopicName] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", content: "" });

  // Fetch subjects on load
  useEffect(() => {
    fetchSubjects();
  }, []);

  const fetchSubjects = async () => {
    const { data, error } = await supabase.from("subjects").select("id, name");
    if (data) setSubjects(data);
  };

  // Fetch topics when subject changes
  useEffect(() => {
    if (!selectedSubject) {
      setTopics([]);
      setTopicQuestions({});
      return;
    }
    fetchTopics();
  }, [selectedSubject]);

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

  const handleCreateNewSubject = async () => {
    if (!newSubjectName.trim()) {
      setMessage({ type: "error", content: "Please enter a subject name." });
      return;
    }

    setIsCreatingSubject(true);
    setMessage({ type: "", content: "" });

    try {
      // User is no longer needed for this insert
      // const { data: { user } } = await supabase.auth.getUser();
      
      const { data: newSubject, error } = await supabase
        .from("subjects")
        .insert({
          name: newSubjectName.trim(),
          // created_by: user.id, // <-- THIS WAS THE PROBLEM
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      // Add to subjects list and select it
      setSubjects([...subjects, newSubject]);
      setSelectedSubject(newSubject.id);
      setNewSubjectName("");
      setMessage({ type: "success", content: "Subject created successfully!" });
      
    } catch (err) {
      setMessage({ type: "error", content: `Error creating subject: ${err.message}` });
    } finally {
      setIsCreatingSubject(false);
    }
  };

  const handleAddNewTopic = async () => {
    if (!newTopicName.trim() || !selectedSubject) {
      setMessage({ type: "error", content: "Please enter a topic name and select a subject first." });
      return;
    }

    // User is no longer needed for this insert
    // const { data: { user } } = await supabase.auth.getUser();
    
    const { data: newTopic, error } = await supabase
      .from("topics")
      .insert({
        name: newTopicName.trim(),
        subject_id: selectedSubject,
        // created_by: user.id, // <-- I REMOVED THIS ONE TOO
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
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session) throw new Error("You must be logged in.");

      const topicsToGenerate = Object.entries(topicQuestions)
        .filter(([_, num]) => num > 0)
        .map(([topic_id, numQuestions]) => ({
          topic_id,
          numQuestions: Number(numQuestions), // Ensure it's a number
          difficulty: "medium", // You can add a difficulty dropdown per topic too!
        }));

      if (topicsToGenerate.length === 0) {
        throw new Error("Please select at least one question for a topic.");
      }

      const response = await fetch(createQuizUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          subject_id: selectedSubject,
          title: quizTitle,
          // Note: created_by is also removed from your edge function (index.ts)
          topics: topicsToGenerate,
        }),
      });
      
      const result = await response.json();

      if (!response.ok || result.error) {
        throw new Error(result.error || `Request failed with status ${response.status}`);
      }

      setMessage({ type: "success", content: `Quiz created successfully! ${result.message || ''}` });
      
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

  // ... rest of your JSX ...
  // (No changes needed in the return() part)
  
  return (
    <form className="form-layout" onSubmit={handleSubmit}>
      <h3 className="form-title" style={{fontSize: '1.2rem', marginBottom: '1rem'}}>Create a New Quiz</h3>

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

      {/* Subject Selection/Creation Section */}
      <div className="form-group">
        <label htmlFor="subject">Select Subject</label>
        <select
          id="subject"
          value={selectedSubject}
          onChange={(e) => setSelectedSubject(e.target.value)}
          required
          disabled={loading}
        >
          <option value="">-- Select a Subject --</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group-inline">
        <input
          type="text"
          placeholder="Or create new subject"
          value={newSubjectName}
          onChange={(e) => setNewSubjectName(e.target.value)}
          disabled={loading || isCreatingSubject}
        />
        <button
          type="button"
          className="btn-secondary" // Assumes you have a secondary button style
          onClick={handleCreateNewSubject}
          disabled={loading || isCreatingSubject || !newSubjectName}
        >
          {isCreatingSubject ? "Creating..." : "Create Subject"}
        </button>
      </div>

      {/* Topic Selection/Creation Section */}
      {selectedSubject && (
        <>
          <div className="form-group-inline">
            <input
              type="text"
              placeholder="Add a new topic"
              value={newTopicName}
              onChange={(e) => setNewTopicName(e.target.value)}
              disabled={loading}
            />
            <button
              type="button"
              className="btn-secondary"
              onClick={handleAddNewTopic}
              disabled={loading || !newTopicName}
            >
              Add Topic
            </button>
          </div>
          
          {/* Number of Questions per Topic */}
          <label style={{marginTop: '1rem', display: 'block', fontWeight: 500}}>
            Number of Questions per Topic
          </label>
          {topics.length > 0 ? (
            topics.map((topic) => (
              <div key={topic.id} className="form-group-inline">
                <label htmlFor={`topic-${topic.id}`}>{topic.name}</label>
                <input
                  id={`topic-${topic.id}`}
                  type="number"
                  value={topicQuestions[topic.id] || 0}
                  onChange={(e) => handleTopicQuestionChange(topic.id, e.target.value)}
                  min={0}
                  max={20}
                  disabled={loading}
                />
              </div>
            ))
          ) : (
            <p style={{color: '#6b7280', fontSize: '0.9rem'}}>
              No topics yet. Add one above to get started!
            </p>
          )}
        </>
      )}

      <button 
        type="submit" 
        className="btn" 
        disabled={loading || !selectedSubject || !quizTitle || topics.length === 0}
        style={{marginTop: '1.5rem'}}
      >
        {loading ? "Generating Quiz..." : "Generate Quiz"}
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