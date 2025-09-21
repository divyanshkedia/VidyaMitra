import React, { useState } from "react";
import { supabase } from "@/supabaseClient";
import { useNavigate, Link } from "react-router-dom";
import "./Auth.css";
import PixelBlast from "@/components/PixelBlast";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    // Step 1: Sign in the user
    const { data: { user }, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    
    if (!user) {
      setError("Login failed. Please check your credentials.");
      setLoading(false);
      return;
    }

    // Step 2: Get the user's role from their profile
    const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single(); // .single() is important to get one object, not an array

    if (profileError) {
        setError("Could not retrieve user profile. Please contact support.");
        setLoading(false);
        return;
    }

    // Step 3: Redirect based on the role
    if (profile?.role === "teacher") {
        navigate("/teacher");
    } else {
        // All other users (including default 'student' role) go to the student page
        navigate("/student");
    }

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
        <h2 className="auth-title">Welcome Back</h2>
        <p className="auth-subtitle">Sign in to continue to your dashboard.</p>
        <form onSubmit={handleLogin} className="auth-form">
          <div className="input-group">
            <input
              className="input-field" type="email" placeholder="Email"
              value={email} onChange={(e) => setEmail(e.target.value)} required
            />
          </div>
          <div className="input-group">
            <input
              className="input-field" type="password" placeholder="Password"
              value={password} onChange={(e) => setPassword(e.target.value)} required
            />
          </div>
          <button type="submit" className="submit-button" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>
        {error && <p className="error-message">{error}</p>}
        <p className="toggle-auth-link">
          Don't have an account? <Link to="/register">Register here</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;