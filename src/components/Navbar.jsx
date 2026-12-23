
import { useState } from "react";
import {
  useNavigate,
  useSearchParams,
  useLocation
} from "react-router-dom";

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

  const [searchParams, setSearchParams] =
    useSearchParams();

  const searchQuery = searchParams.get("search") || "";

  const [showMenu, setShowMenu] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Search Videos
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

  // Open Admin Dashboard
  function handleAdminDashboard() {

    setShowMenu(false);
    navigate("/admin");

  }

  // Logout Function
  async function handleLogout() {

    setLoggingOut(true);

    try {

      await logout();
      setShowMenu(false);
      navigate("/login", { replace: true });

    } catch (error) {

      alert(error.message || "Logout failed.");

    } finally {

      setLoggingOut(false);

    }
  }

  return (

    <header className="navbar">

      {/* Website Logo */}
      <div
        className="logo"
        onClick={() => navigate("/")}
        style={{ cursor: "pointer" }}
      >
        <Play size={28} fill="currentColor" />
        <span>StreamVault</span>
      </div>

      {/* Search Box */}
      <div className="search-box">

        <Search size={20} />

        <input
          type="text"
          placeholder="Search videos..."
          aria-label="Search videos"
          value={searchQuery}
          onChange={(e) =>
            handleSearch(e.target.value)
          }
        />

        {searchQuery && (

          <button
            type="button"
            className="clear-search"
            onClick={() => handleSearch("")}
            aria-label="Clear search"
          >
            <X size={18} />
          </button>

        )}

      </div>

      {/* Profile Section */}
      <div className="profile-container">

        <button
          type="button"
          className="profile-button"
          onClick={() => setShowMenu(!showMenu)}
          aria-expanded={showMenu}
        >

          <UserCircle size={30} />

          <div className="profile-info">

            <span className="profile-name">
              {profile?.full_name || "User"}
            </span>

            <span className="profile-role">
              {isAdmin ? "Administrator" : "Member"}
            </span>

          </div>

          <ChevronDown size={16} />

        </button>

        {/* Profile Dropdown */}
        {showMenu && (

          <div className="profile-dropdown">

            <div className="dropdown-user">

              <strong>
                {profile?.full_name || "User"}
              </strong>

              <span>{user?.email}</span>

              <span className="role-tag">
                {isAdmin ? "Admin" : "User"}
              </span>

            </div>

            {/* Admin Dashboard Button */}
            {isAdmin && (

              <button
                type="button"
                className="dropdown-admin"
                onClick={handleAdminDashboard}
              >

                <ShieldCheck size={18} />

                Admin Dashboard

              </button>

            )}

            {/* Logout Button */}
            <button
              type="button"
              className="logout-button"
              onClick={handleLogout}
              disabled={loggingOut}
            >

              <LogOut size={18} />

              {loggingOut ? "Signing out..." : "Logout"}

            </button>

          </div>

        )}

      </div>

    </header>

  );
}
