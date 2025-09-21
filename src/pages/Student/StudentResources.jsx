import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabaseClient';

const StudentResources = ({ studentProfile }) => {
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (studentProfile) {
      fetchResources();
    }
  }, [studentProfile]);

  const fetchResources = async () => {
    try {
      setLoading(true);
      
      // Fetch all resources (assuming they're publicly available to students)
      // You might want to add filtering based on student's subjects or classes
      const { data, error: resourcesError } = await supabase
        .from('resources')
        .select('*')
        .order('created_at', { ascending: false });

      if (resourcesError) {
        throw resourcesError;
      }

      setResources(data || []);
    } catch (err) {
      console.error('Error fetching resources:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const downloadResource = async (storagePath, title) => {
    try {
      const { data, error } = await supabase.storage
        .from('resources')
        .download(storagePath);

      if (error) {
        throw error;
      }

      // Create download link
      const url = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = title;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error downloading resource:', err);
      alert('Failed to download resource: ' + err.message);
    }
  };

  const getFileExtension = (storagePath) => {
    return storagePath.split('.').pop().toUpperCase();
  };

  const getFileIcon = (storagePath) => {
    const ext = getFileExtension(storagePath).toLowerCase();
    const iconMap = {
      pdf: '📄',
      doc: '📝',
      docx: '📝',
      ppt: '📊',
      pptx: '📊',
      txt: '📄',
      jpg: '🖼️',
      jpeg: '🖼️',
      png: '🖼️'
    };
    return iconMap[ext] || '📁';
  };

  if (loading) {
    return <div className="section-loading">Loading study resources...</div>;
  }

  if (error) {
    return <div className="section-error">Error loading resources: {error}</div>;
  }

  if (resources.length === 0) {
    return (
      <div className="no-data">
        <p>No study resources are currently available.</p>
        <p>Your teachers will upload materials here for you to access.</p>
      </div>
    );
  }

  return (
    <div className="resources-container">
      <div className="resources-grid">
        {resources.map((resource) => (
          <div key={resource.id} className="resource-card">
            <div className="resource-header">
              <div className="file-icon">
                {getFileIcon(resource.storage_path)}
              </div>
              <div className="resource-info">
                <h3 className="resource-title">{resource.title}</h3>
                <span className="file-type">
                  {getFileExtension(resource.storage_path)} File
                </span>
              </div>
            </div>
            
            <div className="resource-details">
              <div className="resource-meta">
                <span className="uploaded-by">
                  By: Teacher
                </span>
                <span className="upload-date">
                  {new Date(resource.created_at).toLocaleDateString()}
                </span>
              </div>
              
              {resource.description && (
                <p className="resource-description">
                  {resource.description}
                </p>
              )}
            </div>
            
            <div className="resource-actions">
              <button 
                className="download-btn"
                onClick={() => downloadResource(resource.storage_path, resource.title)}
              >
                Download
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StudentResources;