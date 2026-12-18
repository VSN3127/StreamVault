import { Play, Search, UserCircle } from "lucide-react";

function Navbar() {
  return (
    <header className="navbar">

      <div className="logo">
        <Play size={28} fill="currentColor" />
        <span>StreamVault</span>
      </div>

      <div className="search-box">
        <Search size={20} />
        <input
          type="text"
          placeholder="Search videos..."
        />
      </div>

      <div className="profile">
        <UserCircle size={28} />
        <span>My Account</span>
      </div>

    </header>
  );
}

export default Navbar;