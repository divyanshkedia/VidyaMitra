import React, { useState } from "react";
import { supabase } from "@/supabaseClient";
import { Link } from "react-router-dom";
import "./Auth.css";
import PixelBlast from "@/components/PixelBlast";

const Register = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("student"); // Default role is 'student'
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    // Step 1: Sign up the user. This fires the backend trigger which creates their profile.
    const { data: { user }, error: signUpError } = await supabase.auth.signUp({ email, password });

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    if (!user) {
      setError("Registration failed. Please try again.");
      setLoading(false);
      return;
    }

    // Step 2: UPDATE the new profile with the selected role.
    // We don't insert, we only update the row the trigger already made.
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ role: role })
      .eq('id', user.id);

    if (updateError) {
      // Show an error but let the user know registration still worked.
      setError(`Registration successful, but could not set role: ${updateError.message}`);
      setLoading(false);
      return;
    }

    setMessage("Registration successful! Please check your email to verify your account.");
    setLoading(false);
  };

  return (
    <div className="auth-page">
      <PixelBlast
        variant="circle"
        color="#7c3aed"
        pixelSize={5}
        patternScale={1.5}
        patternDensity={0.8}
        speed={0.4}
        liquid={true}
        liquidStrength={0.15}
        liquidRadius={0.5}
        rippleIntensityScale={2}
      />
      
      <div className="auth-container">
        <h2 className="auth-title">Create Account</h2>
        <p className="auth-subtitle">Join our academic community today.</p>
        <form onSubmit={handleRegister} className="auth-form">
          <div className="input-group">
            <input
              className="input-field" type="email" placeholder="Email"
              value={email} onChange={(e) => setEmail(e.target.value)} required
            />
          </div>
          <div className="input-group">
            <input
              className="input-field" type="password" placeholder="Password (min. 6 characters)"
              value={password} onChange={(e) => setPassword(e.target.value)} required
            />
          </div>
          <div className="input-group">
            <select
              className="select-field" value={role} onChange={(e) => setRole(e.target.value)}
            >
              <option value="student">I am a Student</option>
              <option value="teacher">I am a Teacher</option>
            </select>
          </div>
          <button type="submit" className="submit-button" disabled={loading}>
            {loading ? "Registering..." : "Register"}
          </button>
        </form>
        {error && <p className="error-message">{error}</p>}
        {message && <p className="success-message">{message}</p>}
        <p className="toggle-auth-link">
          Already have an account? <Link to="/login">Login here</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;