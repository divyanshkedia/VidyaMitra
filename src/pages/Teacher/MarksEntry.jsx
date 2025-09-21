// src/app/teacher/MarksEntry.js
"use client"

import { useState } from 'react';
import { supabase } from '../../supabaseClient';
import Papa from 'papaparse';

const MarksEntry = () => {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState({ type: "", content: "" });
  const [results, setResults] = useState(null);
  const [errors, setErrors] = useState([]);

  const resetForm = () => {
    setFile(null);
    setMessage({ type: "", content: "" });
    setResults(null);
    setErrors([]);
    // Reset the file input
    const fileInput = document.getElementById("marksFile");
    if (fileInput) fileInput.value = "";
  };

  const handleFileChange = (e) => {
    setMessage({ type: "", content: "" });
    setErrors([]);
    setResults(null);
    const selectedFile = e.target.files[0];
    if (selectedFile && selectedFile.type === 'text/csv') {
      setFile(selectedFile);
    } else {
      setFile(null);
      setMessage({ type: "error", content: "Please select a valid .csv file." });
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    
    if (!file) {
      setMessage({ type: "error", content: "Please select a file to upload." });
      return;
    }

    setUploading(true);
    setMessage({ type: "", content: "Processing..." });
    setErrors([]);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: true,
      transformHeader: header => header.trim(),
      error: (error, file) => {
        console.error("Papaparse error:", error, file);
        setMessage({ type: "error", content: `Error parsing CSV file: ${error.message}` });
        setUploading(false);
      },
      complete: async (results) => {
        const parsedData = results.data.filter(record => record.student_id);

        if (!parsedData.length) {
          setMessage({ type: "error", content: "CSV is empty or does not contain valid 'student_id' entries." });
          setUploading(false);
          return;
        }

        setMessage({ type: "", content: `Uploading ${parsedData.length} records...` });

        try {
          console.log("Data being sent to Supabase:", parsedData);

          const { data, error } = await supabase.rpc('bulk_upsert_marks_csv', {
            records: parsedData
          });

          if (error) {
            throw error;
          }

          if (data && data.length > 0) {
            const result = data[0];
            console.log("Setting results:", result); // Debug log
            setResults(result);
            setMessage({ 
              type: "success", 
              content: `Successfully processed ${result.success_count} records. ${result.error_count} errors.` 
            });
            
            if (result.error_count > 0 && result.error_details) {
              setErrors(result.error_details);
            }
          } else {
            console.log("No data returned from function"); // Debug log
            // Still show results even if data structure is different
            setResults({ success_count: "Unknown", error_count: 0, message: "Upload completed" });
            setMessage({ type: "success", content: "Upload completed but no detailed results returned." });
          }

          if (!errors.length) {
            resetForm();
          }

        } catch (error) {
          console.error('Error uploading marks:', error);
          setMessage({ type: "error", content: `Error: ${error.message}` });
        } finally {
          setUploading(false);
        }
      }
    });
  };

  return (
    <form className="form-layout" onSubmit={handleUpload}>
      <div className="form-group">
        <p style={{ margin: '0 0 1rem 0', color: '#6b7280', fontSize: '0.9rem' }}>
          Upload a CSV with columns: <strong>student_id, subject, mse, ise, ese</strong>
        </p>
        <p style={{ margin: '0 0 1.5rem 0', color: '#6b7280', fontSize: '0.9rem' }}>
          MSE is out of 30, ISE is out of 15, and ESE is out of 100
        </p>
      </div>

      <div className="form-group">
        <label htmlFor="marksFile">Choose CSV File</label>
        <input
          id="marksFile"
          type="file"
          accept=".csv"
          onChange={handleFileChange}
          required
          disabled={uploading}
        />
        {file && (
          <p className="file-info">
            Selected: <strong>{file.name}</strong> ({(file.size / 1024 / 1024).toFixed(2)} MB)
          </p>
        )}
      </div>

      <button type="submit" className="btn" disabled={uploading || !file}>
        {uploading ? "Processing..." : "Upload Marks"}
      </button>

      {message.content && (
        <p className={`form-message ${message.type}`}>
          {message.content}
        </p>
      )}
      
      {errors.length > 0 && (
        <div className="error-details">
          <h4>Error Details:</h4>
          <ul>
            {errors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        </div>
      )}
      
      {results && (
        <div className="upload-results">
          <h4>Upload Results:</h4>
          <p>Success: {results.success_count}</p>
          <p>Errors: {results.error_count}</p>
          <p>Total Records Processed: {results.success_count + results.error_count}</p>
        </div>
      )}
    </form>
  );
};

export default MarksEntry;