import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Film, Search, ArrowLeft } from "lucide-react";
import { getVideoViewers } from "../services/api";
import { formatDuration, formatDateTime } from "../utils/formatters";
import "../styles/admin.css";

export default function VideoViewers() {

  const { videoId } = useParams();

  const [video, setVideo] = useState(null);
  const [summary, setSummary] = useState(null);
  const [viewers, setViewers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [thumbFailed, setThumbFailed] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadViewers() {
      setLoading(true);
      setError("");
      setThumbFailed(false);

      try {
        const data = await getVideoViewers(videoId);
        if (!active) return;
        setVideo(data.video || null);
        setSummary(data.summary || null);
        setViewers(data.viewers || []);
      } catch (err) {
        if (active) setError(err.message || "Unable to load viewers");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadViewers();

    return () => {
      active = false;
    };
  }, [videoId]);

  const query = search.trim().toLowerCase();
  const filteredViewers = viewers.filter((viewer) => {
    if (!query) return true;
    return (
      (viewer.full_name || "").toLowerCase().includes(query) ||
      (viewer.email || "").toLowerCase().includes(query) ||
      (viewer.role || "").toLowerCase().includes(query)
    );
  });

  return (
    <div className="admin-page">
      <div className="admin-header-row">
        <div className="admin-header">
          <h1>Video viewers</h1>
          <p>Accounts that watched this video and their playback progress</p>
        </div>

        <Link to="/admin/manage-videos" className="admin-btn-secondary">
          <ArrowLeft size={16} strokeWidth={1.5} />
          Manage videos
        </Link>
      </div>

      {error && <div className="admin-error">{error}</div>}

      {loading && (
        <div className="admin-empty">
          <p>Loading viewers</p>
        </div>
      )}

      {!loading && video && (
        <>
          <div className="viewer-video-banner">
            <div className="viewer-video-thumb">
              {video.thumbnail_url && !thumbFailed ? (
                <img
                  src={video.thumbnail_url}
                  alt={video.title}
                  onError={() => setThumbFailed(true)}
                />
              ) : (
                <Film size={20} strokeWidth={1.5} />
              )}
            </div>

            <div className="viewer-video-meta">
              <h2>{video.title}</h2>
              <p>
                {video.categories?.name || "Uncategorized"}
                {" · "}
                {formatDuration(video.duration_seconds)}
              </p>
            </div>
          </div>

          {summary && (
            <div className="admin-kpi-grid">
              <div className="admin-kpi-card">
                <span className="admin-kpi-label">Viewers</span>
                <span className="admin-kpi-value">{summary.total_viewers}</span>
                <span className="admin-kpi-sub">In watch history</span>
              </div>

              <div className="admin-kpi-card">
                <span className="admin-kpi-label">Completed</span>
                <span className="admin-kpi-value accent-positive">
                  {summary.completed_viewers}
                </span>
                <span className="admin-kpi-sub">Watched to end</span>
              </div>

              <div className="admin-kpi-card">
                <span className="admin-kpi-label">In progress</span>
                <span className="admin-kpi-value">
                  {summary.in_progress_viewers}
                </span>
                <span className="admin-kpi-sub">Partially watched</span>
              </div>

              <div className="admin-kpi-card">
                <span className="admin-kpi-label">Avg completion</span>
                <span className="admin-kpi-value accent-teal">
                  {Number(summary.average_progress_percent || 0).toFixed(1)}%
                </span>
                <span className="admin-kpi-sub">Across viewers</span>
              </div>
            </div>
          )}

          <div className="admin-toolbar">
            <div className="admin-search">
              <Search size={16} strokeWidth={1.5} />
              <input
                type="text"
                placeholder="Search"
                aria-label="Search viewers"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <span className="admin-count">
              {filteredViewers.length} of {viewers.length}
            </span>
          </div>

          <div className="admin-panel-card">
            {viewers.length === 0 ? (
              <p style={{ color: "var(--text-secondary)", textAlign: "center", padding: "24px 0" }}>
                No users have watched this video yet
              </p>
            ) : filteredViewers.length === 0 ? (
              <p style={{ color: "var(--text-secondary)", textAlign: "center", padding: "24px 0" }}>
                No viewers match your search
              </p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Progress</th>
                      <th>Last watched</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredViewers.map((viewer) => (
                      <tr key={viewer.user_id}>
                        <td>
                          {viewer.full_name}
                          <span className="table-sub">
                            {viewer.email || "Email unavailable"}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`meta-tag ${
                              viewer.role === "admin" ? "meta-tag-accent" : ""
                            }`}
                          >
                            {viewer.role}
                          </span>
                        </td>
                        <td>
                          {viewer.completed ? (
                            <span className="meta-tag meta-tag-positive">
                              <span className="meta-dot" />
                              Completed
                            </span>
                          ) : (
                            <span className="meta-tag meta-tag-warning">
                              Watching
                            </span>
                          )}
                        </td>
                        <td>
                          <div className="progress-inline">
                            <div className="progress-inline-track">
                              <div
                                className={`progress-inline-fill ${
                                  viewer.completed ? "done" : ""
                                }`}
                                style={{ width: `${viewer.progress_percent}%` }}
                              />
                            </div>
                            <span className="mono" style={{ fontSize: "12px", minWidth: "36px", textAlign: "right" }}>
                              {viewer.progress_percent}%
                            </span>
                          </div>
                          <span className="table-sub">
                            {formatDuration(viewer.progress_seconds)}
                            {viewer.duration_seconds > 0
                              ? ` / ${formatDuration(viewer.duration_seconds)}`
                              : ""}
                          </span>
                        </td>
                        <td className="mono" style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                          {formatDateTime(viewer.watched_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
