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
    const { data: { user }, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role === "admin") navigate("/admin");
    else if (profile?.role === "teacher") navigate("/teacher");
    else navigate("/student");
    setLoading(false);
  };

  return (
    <div className="auth-page">
      {/* THE FIX IS HERE: We are now passing the correct props to PixelBlast 
        to achieve the vibrant, dense, and interactive effect.
      */}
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