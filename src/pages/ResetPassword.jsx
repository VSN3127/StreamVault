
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
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {

      await resetPassword(password);

      setSuccess("Password updated successfully.");

      setPassword("");
      setConfirmPassword("");

    } catch (err) {

      setError(err.message || "Password reset failed.");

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
          <Play size={30} fill="currentColor" />
          <span>StreamVault</span>
        </div>

        <h1>Reset Password</h1>

        <p className="auth-subtitle">
          Create a new password for your account.
        </p>

        {error && (
          <div className="auth-error">{error}</div>
        )}

        {success && (
          <div className="auth-success">{success}</div>
        )}

        {!user ? (

          <>

            <div className="auth-error">
              Invalid or expired reset link.
              Please request a new link.
            </div>

            <p className="auth-footer">
              <Link to="/forgot-password">
                Request New Link
              </Link>
            </p>

          </>

        ) : success ? (

          <button
            className="auth-button"
            onClick={handleBackToLogin}
          >
            Back to Login
          </button>

        ) : (

          <form onSubmit={handleReset}>

            <label>New Password</label>

            <div className="auth-input">

              <Lock size={19} />

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter new password"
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

            <label>Confirm New Password</label>

            <div className="auth-input">

              <Lock size={19} />

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Confirm new password"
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
              {loading ? "Updating..." : "Reset Password"}
            </button>

          </form>

        )}

      </div>

    </div>
  );
}
