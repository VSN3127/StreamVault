import {
  Home,
  Film,
  LayoutGrid,
  Clock,
  Info,
  Mail
} from "lucide-react";

function Sidebar() {
  return (
    <aside className="sidebar">

      <div className="menu-title">MENU</div>

      <button className="menu-item active">
        <Home size={20} /> Home
      </button>

      <button className="menu-item">
        <Film size={20} /> All Videos
      </button>

      <button className="menu-item">
        <LayoutGrid size={20} /> Categories
      </button>

      <button className="menu-item">
        <Clock size={20} /> Watch History
      </button>

      <div className="menu-title">OTHER</div>

      <button className="menu-item">
        <Info size={20} /> About Us
      </button>

      <button className="menu-item">
        <Mail size={20} /> Contact Us
      </button>

    </aside>
  );
}

export default Sidebar;