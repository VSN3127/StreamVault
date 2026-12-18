
import { useState } from "react";
import { Link } from "react-router-dom";
import { Play, Mail, ArrowLeft } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "../styles/auth.css";

export default function ForgotPassword() {

  const { forgotPassword } = useAuth();

  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {

    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {

      await forgotPassword(email.trim());

      setSuccess(
        "If your account exists, a password reset link will be sent to your email."
      );

    } catch (err) {

      setError(err.message || "Unable to send reset link.");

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

        <h1>Forgot Password?</h1>

        <p className="auth-subtitle">
          Enter your registered email to reset your password.
        </p>

        {error && (
          <div className="auth-error">{error}</div>
        )}

        {success && (
          <div className="auth-success">{success}</div>
        )}

        <form onSubmit={handleSubmit}>

          <label>Email Address</label>

          <div className="auth-input">

            <Mail size={19} />

            <input
              type="email"
              placeholder="Enter registered email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />

          </div>

          <button
            type="submit"
            className="auth-button"
            disabled={loading}
          >
            {loading ? "Sending..." : "Send Reset Link"}
          </button>

        </form>

        <p className="auth-footer">

          <Link to="/login">
            <ArrowLeft size={14} /> Back to Login
          </Link>

        </p>

      </div>

    </div>
  );
}
