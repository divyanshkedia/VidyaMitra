import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabaseClient';

const StudentMarks = ({ studentProfile }) => {
  const [marks, setMarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (studentProfile) {
      fetchMarks();
    }
  }, [studentProfile]);

  const fetchMarks = async () => {
    try {
      setLoading(true);
      
      // Fetch marks for this student
      const { data, error: marksError } = await supabase
        .from('marks')
        .select('*')
        .eq('student_uuid', studentProfile.id)
        .order('created_at', { ascending: false });

      if (marksError) {
        throw marksError;
      }

      setMarks(data || []);
    } catch (err) {
      console.error('Error fetching marks:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="section-loading">Loading your marks...</div>;
  }

  if (error) {
    return <div className="section-error">Error loading marks: {error}</div>;
  }

  if (marks.length === 0) {
    return (
      <div className="no-data">
        <p>No marks have been uploaded yet.</p>
        <p>Your marks will appear here once your teacher uploads them.</p>
      </div>
    );
  }

  return (
    <div className="marks-container">
      <div className="marks-grid">
        {marks.map((mark) => (
          <div key={mark.id} className="mark-card">
            <div className="mark-header">
              <h3 className="subject-name">{mark.subject}</h3>
              <span className={`grade-badge grade-${mark.grade?.toLowerCase()}`}>
                {mark.grade}
              </span>
            </div>
            
            <div className="mark-details">
              <div className="exam-scores">
                <div className="score-item">
                  <span className="score-label">MSE</span>
                  <span className="score-value">{mark.mse}/30</span>
                </div>
                <div className="score-item">
                  <span className="score-label">ISE</span>
                  <span className="score-value">{mark.ise}/15</span>
                </div>
                <div className="score-item">
                  <span className="score-label">ESE</span>
                  <span className="score-value">{mark.ese}/100</span>
                </div>
              </div>
              
              <div className="total-section">
                <div className="total-score">
                  <span className="total-label">Total:</span>
                  <span className="total-value">
                    {(mark.mse || 0) + (mark.ise || 0) + (mark.ese || 0)}/145
                  </span>
                </div>
                <div className="percentage">
                  <span className="percentage-value">
                    {mark.percentage ? `${mark.percentage.toFixed(1)}%` : 'N/A'}
                  </span>
                </div>
              </div>
            </div>
            
            <div className="mark-footer">
              <span className="exam-type">{mark.exam_type || 'Regular'}</span>
              <span className="upload-date">
                {new Date(mark.created_at).toLocaleDateString()}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StudentMarks;