import React, { useState } from "react";
import { supabase } from "../supabaseClient";
import { useNavigate, Link } from "react-router-dom";
import "./Auth.css"; // <-- IMPORT THE CSS FILE

const Register = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("student");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    const {
      data: { user },
      error,
    } = await supabase.auth.signUp({ email, password });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    // Store role in profiles table
    const { error: insertError } = await supabase
      .from("profiles")
      .insert([{ id: user.id, role }]);
    if (insertError) {
      setError(insertError.message);
      setLoading(false);
      return;
    }

    setMessage(
      "Registration successful! Please check your email to verify your account."
    );
    setLoading(false);
    // Optional: redirect after a few seconds
    // setTimeout(() => navigate('/login'), 3000);
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <h2 className="auth-title">Create Account</h2>
        <p className="auth-subtitle">Join our academic community today.</p>
        <form onSubmit={handleRegister} className="auth-form">
          <div className="input-group">
            <input
              className="input-field"
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="input-group">
            <input
              className="input-field"
              type="password"
              placeholder="Password (min. 6 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <div className="input-group">
            <select
              className="select-field"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="student">I am a Student</option>
              <option value="teacher">I am a Teacher</option>
              {/* Note: You might want to restrict 'Admin' role creation to a backend process */}
              {/* <option value="admin">Admin</option> */}
            </select>
          </div>
          <button type="submit" className="submit-button" disabled={loading}>
            {loading ? "Registering..." : "Register"}
          </button>
        </form>
        {error && <p className="error-message">{error}</p>}
        {message && <p className="success-message">{message}</p>}{" "}
        {/* You can style .success-message similarly to .error-message with a green color */}
        <p className="toggle-auth-link">
          Already have an account? <Link to="/login">Login here</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
