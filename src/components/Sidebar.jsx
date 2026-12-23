
import {
  Home,
  Film,
  LayoutGrid,
  Clock,
  Info,
  Mail
} from "lucide-react";

import { NavLink } from "react-router-dom";

function Sidebar() {

  function menuClass({ isActive }) {
    return isActive
      ? "menu-item active"
      : "menu-item";
  }

  return (

    <aside className="sidebar">

      <div className="menu-title">MENU</div>

      <NavLink to="/" end className={menuClass}>
        <Home size={20} /> Home
      </NavLink>

      <NavLink to="/videos" className={menuClass}>
        <Film size={20} /> All Videos
      </NavLink>

      <NavLink to="/categories" className={menuClass}>
        <LayoutGrid size={20} /> Categories
      </NavLink>

      <NavLink to="/history" className={menuClass}>
        <Clock size={20} /> Watch History
      </NavLink>

      <div className="menu-title">OTHER</div>

      <NavLink to="/about" className={menuClass}>
        <Info size={20} /> About Us
      </NavLink>

      <NavLink to="/contact" className={menuClass}>
        <Mail size={20} /> Contact Us
      </NavLink>

    </aside>

  );
}

export default Sidebar;
