import {
  Home,
  Film,
  LayoutGrid,
  Clock,
  Minimize2,
  ShieldCheck,
  Upload,
  FolderCog,
  BarChart3,
  Info,
  Mail
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Sidebar({ backendStatus = "Connected" }) {

  const { isAdmin } = useAuth();

  function menuClass({ isActive }) {
    return isActive ? "menu-item active" : "menu-item";
  }

  return (
    <aside className="sidebar">
      <div className="menu-title">Library</div>

      <NavLink to="/" end className={menuClass}>
        <Home size={16} strokeWidth={1.5} />
        Home
      </NavLink>

      <NavLink to="/videos" className={menuClass}>
        <Film size={16} strokeWidth={1.5} />
        All videos
      </NavLink>

      <NavLink to="/categories" className={menuClass}>
        <LayoutGrid size={16} strokeWidth={1.5} />
        Categories
      </NavLink>

      <NavLink to="/history" className={menuClass}>
        <Clock size={16} strokeWidth={1.5} />
        Watch history
      </NavLink>

      <div className="menu-title">Tools</div>

      <NavLink to="/compress" className={menuClass}>
        <Minimize2 size={16} strokeWidth={1.5} />
        Video compressor
      </NavLink>

      {isAdmin && (
        <>
          <div className="menu-title">Admin</div>

          <NavLink to="/admin" end className={menuClass}>
            <ShieldCheck size={16} strokeWidth={1.5} />
            Overview
          </NavLink>

          <NavLink to="/admin/add-video" className={menuClass}>
            <Upload size={16} strokeWidth={1.5} />
            Upload video
          </NavLink>

          <NavLink to="/admin/manage-videos" className={menuClass}>
            <FolderCog size={16} strokeWidth={1.5} />
            Manage videos
          </NavLink>

          <NavLink to="/admin/compression-stats" className={menuClass}>
            <BarChart3 size={16} strokeWidth={1.5} />
            Compression stats
          </NavLink>
        </>
      )}

      <div className="menu-title">Info</div>

      <NavLink to="/about" className={menuClass}>
        <Info size={16} strokeWidth={1.5} />
        About
      </NavLink>

      <NavLink to="/contact" className={menuClass}>
        <Mail size={16} strokeWidth={1.5} />
        Contact
      </NavLink>

      <div className="sidebar-footer">
        <div className="backend-status">
          <span
            className={
              backendStatus === "Connected"
                ? "status-online"
                : "status-offline"
            }
          />
          <span>API {backendStatus.toLowerCase()}</span>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
