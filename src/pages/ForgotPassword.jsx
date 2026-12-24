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
        "If an account exists for this email, a reset link has been sent."
      );
    } catch (err) {
      setError(err.message || "Unable to send reset link");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <Play size={18} strokeWidth={1.75} fill="currentColor" />
          <span>StreamVault</span>
        </div>

        <h1>Reset password</h1>
        <p className="auth-subtitle">
          Enter your registered email to receive a reset link
        </p>

        {error && <div className="auth-error">{error}</div>}
        {success && <div className="auth-success">{success}</div>}

        <form onSubmit={handleSubmit}>
          <label htmlFor="forgot-email">Email</label>
          <div className="auth-input">
            <Mail size={16} strokeWidth={1.5} />
            <input
              id="forgot-email"
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <button type="submit" className="auth-button" disabled={loading}>
            {loading ? "Sending" : "Send reset link"}
          </button>
        </form>

        <p className="auth-footer">
          <Link
            to="/login"
            style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
          >
            <ArrowLeft size={14} strokeWidth={1.5} />
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
