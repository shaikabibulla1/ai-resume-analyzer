import { useState } from "react";
import { motion } from "framer-motion";

function Login({ setToken }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignup, setIsSignup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);

    const url = isSignup ? "http://localhost:5000/register" : "http://localhost:5000/login";

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (isSignup) {
        if (!res.ok) {
          setError(data.message || "Signup failed");
        } else {
          alert("Signup Successful");
          setIsSignup(false);
        }
      } else {
        if (data.token) {
          localStorage.setItem("token", data.token);
          setToken(data.token);
        } else {
          setError(data.message || "Login failed");
        }
      }
    } catch (err) {
      console.error(err);
      setError("Server error. Try again later.");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter") {
      handleSubmit();
    }
  };

  return (
    <div className="login-container">
      <motion.div
        className="login-card"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h2>{isSignup ? "Create account" : "Welcome back"}</h2>
        <p className="login-subtitle">
          {isSignup
            ? "Register and start optimizing your resumes."
            : "Sign in to your dashboard and analyze resumes fast."}
        </p>

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={handleKeyDown}
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={handleKeyDown}
        />

        <button className="primary-button" onClick={handleSubmit} disabled={loading}>
          {loading
            ? isSignup
              ? "Creating account..."
              : "Signing in..."
            : isSignup
            ? "Sign up"
            : "Login"}
        </button>

        {error && <div className="alert">{error}</div>}

        <p className="toggle-text" onClick={() => setIsSignup(!isSignup)}>
          {isSignup
            ? "Already have an account? Login"
            : "New here? Create an account"}
        </p>
      </motion.div>
    </div>
  );
}

export default Login;
