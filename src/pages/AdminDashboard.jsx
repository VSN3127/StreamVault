
import { Link } from "react-router-dom";
import { ShieldCheck, Upload, Film } from "lucide-react";
import "../styles/admin.css";

export default function AdminDashboard() {
  return (
    <div className="admin-page">

      <div className="admin-header">
        <ShieldCheck size={36} />
        <h1>Admin Dashboard</h1>
        <p>Manage your StreamVault video library</p>
      </div>

      <div className="admin-grid">

        <div className="admin-card">
          <Upload size={36} />
          <h2>Upload Video</h2>
          <p>Add a new video to your private library.</p>

          <Link to="/admin/add-video" className="admin-btn">
            Add Video
          </Link>
        </div>

        <div className="admin-card">
          <Film size={36} />
          <h2>Manage Videos</h2>
          <p>View, edit and delete uploaded videos.</p>
         <Link
           to="/admin/manage-videos"
           className="admin-btn"
            >
            Manage Videos
</Link>
        </div>

      </div>

      <Link to="/" className="admin-back">
        Back to Home
      </Link>

    </div>
  );
}
