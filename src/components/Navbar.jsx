import { useState } from "react";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import {
  Play,
  Search,
  UserCircle,
  ChevronDown,
  LogOut,
  ShieldCheck,
  X
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {

  const { user, profile, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get("search") || "";

  const [showMenu, setShowMenu] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  function handleSearch(value) {
    const params = new URLSearchParams();
    if (value) {
      params.set("search", value);
    }

    if (location.pathname === "/") {
      setSearchParams(params, { replace: true });
    } else {
      navigate({
        pathname: "/",
        search: params.toString()
      });
    }
  }

  function handleAdminDashboard() {
    setShowMenu(false);
    navigate("/admin");
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
      setShowMenu(false);
      navigate("/login", { replace: true });
    } catch (error) {
      alert(error.message || "Logout failed");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="navbar">
      <button
        type="button"
        className="logo"
        onClick={() => navigate("/")}
      >
        <Play size={18} strokeWidth={1.75} fill="currentColor" />
        <span>StreamVault</span>
      </button>

      <div className="search-box">
        <Search size={16} strokeWidth={1.5} />
        <input
          type="text"
          placeholder="Search"
          aria-label="Search videos"
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)}
        />
        {searchQuery && (
          <button
            type="button"
            className="clear-search"
            onClick={() => handleSearch("")}
            aria-label="Clear search"
          >
            <X size={14} strokeWidth={1.5} />
          </button>
        )}
      </div>

      <div className="profile-container">
        <button
          type="button"
          className="profile-button"
          onClick={() => setShowMenu(!showMenu)}
          aria-expanded={showMenu}
        >
          <UserCircle size={18} strokeWidth={1.5} />
          <div className="profile-info">
            <span className="profile-name">
              {profile?.full_name || "User"}
            </span>
            <span className="profile-role">
              {isAdmin ? "Admin" : "Member"}
            </span>
          </div>
          <ChevronDown size={14} strokeWidth={1.5} />
        </button>

        {showMenu && (
          <div className="profile-dropdown">
            <div className="dropdown-user">
              <strong>{profile?.full_name || "User"}</strong>
              <span>{user?.email}</span>
              <span className="role-tag">
                {isAdmin ? "admin" : "member"}
              </span>
            </div>

            {isAdmin && (
              <button
                type="button"
                className="dropdown-admin"
                onClick={handleAdminDashboard}
              >
                <ShieldCheck size={16} strokeWidth={1.5} />
                Admin overview
              </button>
            )}

            <button
              type="button"
              className="logout-button"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              <LogOut size={16} strokeWidth={1.5} />
              {loggingOut ? "Signing out" : "Sign out"}
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
