import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Upload, FolderCog, BarChart3, ArrowUpRight } from "lucide-react";
import { getAdminOverview } from "../services/api";
import { formatBytes } from "../utils/formatters";
import "../styles/admin.css";

export default function AdminDashboard() {

  const [overview, setOverview] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    getAdminOverview()
      .then((data) => {
        if (active) setOverview(data.overview || null);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });

    return () => {
      active = false;
    };
  }, []);

  const totalOrig = overview?.total_saved_bytes || 0;

  return (
    <div className="admin-page">
      <div className="admin-header-row">
        <div className="admin-header">
          <h1>Admin overview</h1>
          <p>Library storage, compression savings, and viewer activity</p>
        </div>

        <div className="admin-header-actions">
          <Link to="/admin/compression-stats" className="admin-btn-secondary">
            <BarChart3 size={16} strokeWidth={1.5} />
            Compression stats
          </Link>
          <Link to="/admin/add-video" className="admin-btn">
            <Upload size={16} strokeWidth={1.5} />
            Upload video
          </Link>
        </div>
      </div>

      {error && (
        <div className="admin-error">
          Unable to load live stats: {error}
        </div>
      )}

      {overview && (
        <div className="admin-kpi-grid">
          <div className="admin-kpi-card">
            <span className="admin-kpi-label">Videos</span>
            <span className="admin-kpi-value">{overview.total_videos}</span>
            <span className="admin-kpi-sub">
              {overview.compressed_videos} compressed
            </span>
          </div>

          <div className="admin-kpi-card">
            <span className="admin-kpi-label">Storage saved</span>
            <span className="admin-kpi-value accent-teal">
              {formatBytes(totalOrig)}
            </span>
            <span className="admin-kpi-sub">
              {Number(overview.overall_saved_percentage || 0).toFixed(2)}% vs original
            </span>
          </div>

          <div className="admin-kpi-card">
            <span className="admin-kpi-label">Total views</span>
            <span className="admin-kpi-value">{overview.total_views}</span>
            <span className="admin-kpi-sub">Tracked via watch history</span>
          </div>

          <div className="admin-kpi-card">
            <span className="admin-kpi-label">Unique viewers</span>
            <span className="admin-kpi-value">{overview.unique_viewers}</span>
            <span className="admin-kpi-sub">Registered accounts</span>
          </div>
        </div>
      )}

      <div className="admin-bento">
        <div className="admin-card">
          <h2>Manage library</h2>
          <p>
            Edit video metadata, permanently remove files from Supabase storage,
            and inspect which accounts have watched each video with completion
            percentages.
          </p>
          <div className="admin-card-actions">
            <Link to="/admin/manage-videos" className="admin-btn">
              <FolderCog size={16} strokeWidth={1.5} />
              Manage videos
            </Link>
            <Link to="/admin/add-video" className="admin-btn-secondary">
              <Upload size={16} strokeWidth={1.5} />
              Upload video
            </Link>
          </div>
        </div>

        <div className="admin-card">
          <h2>Compression telemetry</h2>
          <p>
            Compare original versus compressed sizes, SSIM scores against the
            0.98 threshold, and FFmpeg encoding duration.
          </p>
          <div className="admin-card-actions">
            <Link to="/admin/compression-stats" className="admin-btn-secondary">
              View stats
              <ArrowUpRight size={15} strokeWidth={1.5} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
