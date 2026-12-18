
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Play, User, Mail, Lock, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "../styles/auth.css";

export default function Signup() {

  const { signup } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSignup(e) {

    e.preventDefault();

    setError("");
    setSuccess("");

    if (!fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {

      const data = await signup(
        fullName.trim(),
        email.trim(),
        password
      );

      if (data.session) {

        navigate("/", { replace: true });

      } else {

        setSuccess(
          "Please check your email for the verification link."
        );

        setPassword("");
        setConfirmPassword("");
      }

    } catch (err) {

      setError(err.message || "Registration failed.");

    } finally {

      setLoading(false);
    }
  }

  return (

    <div className="auth-page">

      <div className="auth-card">

        <div className="auth-logo">
          <Play size={30} fill="currentColor" />
          <span>StreamVault</span>
        </div>

        <h1>Create Account</h1>

        <p className="auth-subtitle">
          Join StreamVault and start watching.
        </p>

        {error && (
          <div className="auth-error">{error}</div>
        )}

        {success && (
          <div className="auth-success">{success}</div>
        )}

        <form onSubmit={handleSignup}>

          <label>Full Name</label>

          <div className="auth-input">
            <User size={19} />

            <input
              type="text"
              placeholder="Enter your full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              autoComplete="name"
              required
            />
          </div>

          <label>Email Address</label>

          <div className="auth-input">
            <Mail size={19} />

            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <label>Password</label>

          <div className="auth-input">
            <Lock size={19} />

            <input
              type={showPassword ? "text" : "password"}
              placeholder="Create a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />

            <button
              type="button"
              className="password-toggle"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>

          <label>Confirm Password</label>

          <div className="auth-input">
            <Lock size={19} />

            <input
              type={showPassword ? "text" : "password"}
              placeholder="Confirm your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              required
            />
          </div>

          <button
            type="submit"
            className="auth-button"
            disabled={loading}
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>

        </form>

        <p className="auth-footer">
          Already have an account?{" "}
          <Link to="/login">Sign In</Link>
        </p>

      </div>

    </div>
  );
}
