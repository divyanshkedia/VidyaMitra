import React, { useState } from "react";
import { supabase } from "../../supabaseClient";
import "./Teacher.css";

const ResourceUpload = () => {
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState("");
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState({ type: "", content: "" });

  const resetForm = () => {
    setFile(null);
    setTitle("");
    setMessage({ type: "", content: "" });
    // Reset the file input
    const fileInput = document.getElementById("resourceFile");
    if (fileInput) fileInput.value = "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setMessage({ type: "error", content: "Please select a file to upload." });
      return;
    }

    setUploading(true);
    setMessage({ type: "", content: "" });

    try {
      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;

      const fileExt = file.name.split(".").pop();
      const fileName = `${Date.now()}.${fileExt}`;
      
      // Upload file to storage
      const { data, error: uploadError } = await supabase.storage
        .from("resources")
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Save metadata to database
      const { error: dbError } = await supabase.from("resources_meta").insert([
        {
          title,
          file_path: data.path,
          uploaded_by: user?.id,
        },
      ]);

      if (dbError) throw dbError;

      setMessage({ type: "success", content: "Resource uploaded successfully!" });
      resetForm();
      
    } catch (error) {
      console.error("Upload error:", error);
      setMessage({ type: "error", content: `Error: ${error.message}` });
    } finally {
      setUploading(false);
    }
  };

  return (
    <form className="form-layout" onSubmit={handleSubmit}>
      <div className="form-group">
        <label htmlFor="resourceTitle">Resource Title</label>
        <input
          id="resourceTitle"
          type="text"
          placeholder="e.g., Data Structures Notes"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          disabled={uploading}
        />
      </div>
      
      <div className="form-group">
        <label htmlFor="resourceFile">Choose File</label>
        <input
          id="resourceFile"
          type="file"
          onChange={(e) => setFile(e.target.files[0])}
          required
          disabled={uploading}
          accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.jpg,.jpeg,.png"
        />
        {file && (
          <p className="file-info">
            Selected: <strong>{file.name}</strong> ({(file.size / 1024 / 1024).toFixed(2)} MB)
          </p>
        )}
      </div>

      <button type="submit" className="btn" disabled={uploading || !file || !title}>
        {uploading ? "Uploading..." : "Upload Resource"}
      </button>

      {message.content && (
        <p className={`form-message ${message.type}`}>
          {message.content}
        </p>
      )}
    </form>
  );
};

export default ResourceUpload;