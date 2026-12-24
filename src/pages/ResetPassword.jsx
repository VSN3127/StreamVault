import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Play, Lock, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "../styles/auth.css";

export default function ResetPassword() {

  const { user, resetPassword, logout } = useAuth();
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleReset(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);

    try {
      await resetPassword(password);
      setSuccess("Password updated");
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err.message || "Password reset failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleBackToLogin() {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <Play size={18} strokeWidth={1.75} fill="currentColor" />
          <span>StreamVault</span>
        </div>

        <h1>New password</h1>
        <p className="auth-subtitle">
          Choose a new password for your account
        </p>

        {error && <div className="auth-error">{error}</div>}
        {success && <div className="auth-success">{success}</div>}

        {!user ? (
          <>
            <div className="auth-error">
              Invalid or expired reset link. Request a new one.
            </div>
            <p className="auth-footer">
              <Link to="/forgot-password">Request new link</Link>
            </p>
          </>
        ) : success ? (
          <button
            type="button"
            className="auth-button"
            onClick={handleBackToLogin}
          >
            Back to sign in
          </button>
        ) : (
          <form onSubmit={handleReset}>
            <label htmlFor="reset-password">New password</label>
            <div className="auth-input">
              <Lock size={16} strokeWidth={1.5} />
              <input
                id="reset-password"
                type={showPassword ? "text" : "password"}
                placeholder="At least 8 characters"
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
                {showPassword
                  ? <EyeOff size={16} strokeWidth={1.5} />
                  : <Eye size={16} strokeWidth={1.5} />}
              </button>
            </div>

            <label htmlFor="reset-confirm">Confirm password</label>
            <div className="auth-input">
              <Lock size={16} strokeWidth={1.5} />
              <input
                id="reset-confirm"
                type={showPassword ? "text" : "password"}
                placeholder="Repeat password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>

            <button type="submit" className="auth-button" disabled={loading}>
              {loading ? "Updating" : "Update password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
