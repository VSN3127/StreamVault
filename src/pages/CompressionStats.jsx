import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { getCompressionStats } from "../services/api";
import { formatBytes, formatSsim, formatDateTime } from "../utils/formatters";
import "../styles/admin.css";

function renderStatusTag(video) {
  if (video.compression_applied) {
    return (
      <span className="meta-tag meta-tag-accent">
        <span className="meta-dot" />
        Compressed
      </span>
    );
  }
  if (video.compression_enabled === false) {
    return <span className="meta-tag">Disabled</span>;
  }
  if (video.original_size_bytes !== null && video.original_size_bytes !== undefined) {
    return <span className="meta-tag meta-tag-warning">Retained</span>;
  }
  return <span className="meta-tag">No data</span>;
}

export default function CompressionStats() {

  const [summary, setSummary] = useState(null);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    getCompressionStats()
      .then((data) => {
        if (!active) return;
        setSummary(data.summary || null);
        setVideos(data.videos || []);
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to load compression stats");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const totalOrig = summary?.total_original_bytes || 0;
  const totalComp = summary?.total_compressed_bytes || 0;
  const totalSaved = summary?.total_saved_bytes || 0;
  const usedPct = totalOrig > 0 ? Math.min(100, (totalComp / totalOrig) * 100) : 0;
  const savedPct = totalOrig > 0 ? Math.max(0, 100 - usedPct) : 0;

  return (
    <div className="admin-page">
      <div className="admin-header-row">
        <div className="admin-header">
          <h1>Compression stats</h1>
          <p>Storage savings, SSIM quality scores, and encoding duration</p>
        </div>

        <Link to="/admin/manage-videos" className="admin-btn-secondary">
          Manage videos
        </Link>
      </div>

      {error && <div className="admin-error">{error}</div>}

      {loading && (
        <div className="admin-empty">
          <p>Loading compression stats</p>
        </div>
      )}

      {!loading && summary && (
        <>
          <div className="admin-kpi-grid">
            <div className="admin-kpi-card">
              <span className="admin-kpi-label">Storage saved</span>
              <span className="admin-kpi-value accent-teal">
                {formatBytes(totalSaved)}
              </span>
              <span className="admin-kpi-sub">
                -{Number(summary.overall_saved_percentage || 0).toFixed(2)}% vs original
              </span>
            </div>

            <div className="admin-kpi-card">
              <span className="admin-kpi-label">Compressed</span>
              <span className="admin-kpi-value">
                {summary.compressed_videos} / {summary.total_videos}
              </span>
              <span className="admin-kpi-sub">
                {summary.retained_original_videos} retained · {summary.disabled_videos} off
              </span>
            </div>

            <div className="admin-kpi-card">
              <span className="admin-kpi-label">Avg SSIM</span>
              <span className="admin-kpi-value">
                {formatSsim(summary.average_ssim)}
              </span>
              <span className="admin-kpi-sub">Threshold 0.9800</span>
            </div>

            <div className="admin-kpi-card">
              <span className="admin-kpi-label">Avg encode time</span>
              <span className="admin-kpi-value">
                {summary.average_processing_time_seconds !== null
                  ? `${summary.average_processing_time_seconds}s`
                  : "—"}
              </span>
              <span className="admin-kpi-sub">
                Total {summary.total_processing_time_seconds || 0}s
              </span>
            </div>
          </div>

          {totalOrig > 0 && (
            <div className="admin-panel-card">
              <h2>Storage breakdown</h2>
              <div className="storage-bar-track">
                <div
                  className="storage-bar-used"
                  style={{ width: `${usedPct}%` }}
                />
                <div
                  className="storage-bar-saved"
                  style={{ width: `${savedPct}%` }}
                />
              </div>

              <div className="storage-bar-legend">
                <span>
                  <span className="legend-dot dot-accent" />
                  Stored <strong>{formatBytes(totalComp)}</strong> ({usedPct.toFixed(1)}%)
                </span>
                <span>
                  <span className="legend-dot dot-saved" />
                  Saved <strong>{formatBytes(totalSaved)}</strong> ({savedPct.toFixed(1)}%)
                </span>
                <span>
                  Original <strong>{formatBytes(totalOrig)}</strong>
                </span>
              </div>
            </div>
          )}

          <div className="admin-panel-card">
            <h2>Per-video breakdown</h2>

            {videos.length === 0 ? (
              <p style={{ color: "var(--text-secondary)" }}>No videos uploaded yet</p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Video</th>
                      <th>Status</th>
                      <th className="num">Original</th>
                      <th className="num">Final</th>
                      <th className="num">Saved</th>
                      <th>CRF</th>
                      <th className="num">SSIM</th>
                      <th className="num">Time</th>
                      <th>Viewers</th>
                    </tr>
                  </thead>
                  <tbody>
                    {videos.map((video) => {
                      const saved = Number(video.saved_percentage || 0);
                      const hasSizes =
                        video.original_size_bytes !== null &&
                        video.original_size_bytes !== undefined;
                      const res =
                        video.resolution_width && video.resolution_height
                          ? `${video.resolution_width}x${video.resolution_height}`
                          : null;
                      const fpsText =
                        video.fps !== null && video.fps !== undefined
                          ? `${Number(video.fps).toFixed(0)} fps`
                          : null;

                      return (
                        <tr key={video.id}>
                          <td>
                            {video.title}
                            <span className="table-sub">
                              {video.categories?.name || "Uncategorized"}
                              {res ? ` · ${res}` : ""}
                              {fpsText ? ` · ${fpsText}` : ""}
                              {` · ${formatDateTime(video.created_at)}`}
                            </span>
                          </td>
                          <td>{renderStatusTag(video)}</td>
                          <td className="num">{formatBytes(video.original_size_bytes)}</td>
                          <td className="num">{formatBytes(video.compressed_size_bytes)}</td>
                          <td className={`num ${saved > 0 ? "accent-teal" : ""}`}>
                            {hasSizes ? (
                              <>
                                -{saved.toFixed(2)}%
                                <span className="table-sub">
                                  {formatBytes(video.saved_bytes)}
                                </span>
                              </>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="mono">
                            {video.compression_quality ? `CRF ${video.compression_quality}` : "—"}
                            {video.compression_preset && (
                              <span className="table-sub">{video.compression_preset}</span>
                            )}
                          </td>
                          <td className="num">{formatSsim(video.quality_score)}</td>
                          <td className="num">
                            {video.processing_time_seconds !== null &&
                            video.processing_time_seconds !== undefined
                              ? `${video.processing_time_seconds}s`
                              : "—"}
                            {video.total_attempts !== null &&
                              video.total_attempts !== undefined && (
                                <span className="table-sub">
                                  {video.total_attempts} {video.total_attempts === 1 ? "try" : "tries"}
                                </span>
                              )}
                          </td>
                          <td>
                            <Link
                              to={`/admin/videos/${video.id}/viewers`}
                              className="report-link"
                            >
                              View
                              <ArrowUpRight size={14} strokeWidth={1.5} />
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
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
