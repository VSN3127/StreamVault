import { useEffect, useRef, useState } from "react";
import { Minimize2, Film, Download, CheckCircle2, AlertCircle } from "lucide-react";
import { compressVideo } from "../services/api";
import { formatBytes, formatSsim } from "../utils/formatters";
import "../styles/compressor.css";

const QUALITY_OPTIONS = [
  {
    value: 16,
    label: "High quality",
    badge: "CRF 16",
    hint: "Minimal loss, moderate savings"
  },
  {
    value: 18,
    label: "Balanced",
    badge: "CRF 18 · default",
    hint: "Visually lossless with strong compression"
  },
  {
    value: 23,
    label: "Max savings",
    badge: "CRF 23",
    hint: "Smallest file size, SSIM-verified"
  }
];

export default function VideoCompressor() {

  const [video, setVideo] = useState(null);
  const [quality, setQuality] = useState(18);
  const [compressing, setCompressing] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);

  const fileInputRef = useRef(null);
  const activeUrlRef = useRef(null);

  useEffect(() => {
    return () => {
      if (activeUrlRef.current) {
        URL.revokeObjectURL(activeUrlRef.current);
      }
    };
  }, []);

  async function handleCompress(event) {
    event.preventDefault();
    setError("");

    if (!video) {
      setError("Choose an MP4 video file");
      return;
    }

    if (video.type !== "video/mp4") {
      setError("Only MP4 videos are allowed");
      return;
    }

    if (video.size > 50 * 1024 * 1024) {
      setError("Video size must not exceed 50 MB");
      return;
    }

    const formData = new FormData();
    formData.append("video", video);
    formData.append("compression_quality", String(quality));

    setCompressing(true);

    try {
      const { blob, stats, filename } = await compressVideo(formData);

      if (activeUrlRef.current) {
        URL.revokeObjectURL(activeUrlRef.current);
      }

      const downloadUrl = URL.createObjectURL(blob);
      activeUrlRef.current = downloadUrl;

      const entry = {
        id: `${Date.now()}`,
        filename,
        originalName: stats.original_filename || video.name,
        downloadUrl,
        stats
      };

      setResult(entry);
      setHistory((prev) => [entry, ...prev].slice(0, 10));
      setVideo(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (err) {
      setError(err.message || "Compression failed");
    } finally {
      setCompressing(false);
    }
  }

  const stats = result?.stats || null;
  const originalBytes = stats?.original_size_bytes || 0;
  const finalBytes = stats?.compressed_size_bytes || 0;
  const savedBytes = stats?.saved_bytes || 0;
  const finalPct = originalBytes > 0 ? Math.min(100, (finalBytes / originalBytes) * 100) : 0;
  const savedPct = originalBytes > 0 ? Math.max(0, 100 - finalPct) : 0;

  return (
    <div className="content-page compressor-page">
      <div className="page-heading">
        <h1>Video compressor</h1>
        <p>
          Adaptive H.264 MP4 compression with SSIM verification (0.98 minimum) and lossless audio copy
        </p>
      </div>

      <form className="compressor-card" onSubmit={handleCompress}>
        {error && (
          <div className="compressor-alert compressor-alert-error">{error}</div>
        )}

        <div className="compressor-dropzone">
          <Film size={24} strokeWidth={1.5} />
          <p>Select an MP4 file</p>
          <small>Max 50 MB · audio stream copied unchanged</small>

          <input
            ref={fileInputRef}
            type="file"
            accept="video/mp4,.mp4"
            onChange={(e) => {
              setError("");
              setVideo(e.target.files[0] || null);
            }}
            disabled={compressing}
            required
          />

          {video && (
            <div className="compressor-selected">
              {video.name} · {formatBytes(video.size)}
            </div>
          )}
        </div>

        <div className="compressor-quality-group">
          <span className="compressor-quality-label">Target quality</span>
          <div className="compressor-quality-grid">
            {QUALITY_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`compressor-quality-option ${
                  quality === option.value ? "active" : ""
                }`}
                onClick={() => setQuality(option.value)}
                disabled={compressing}
              >
                <strong>{option.label}</strong>
                <span className="compressor-quality-badge">{option.badge}</span>
                <span className="compressor-quality-hint">{option.hint}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="compressor-submit-row">
          <button
            type="submit"
            className="compressor-submit-btn"
            disabled={compressing || !video}
          >
            <Minimize2 size={16} strokeWidth={1.5} />
            {compressing ? "Compressing" : "Compress MP4"}
          </button>

          <span className="compressor-note">
            Original file is returned unchanged if output is not smaller
          </span>
        </div>
      </form>

      {result && stats && (
        <div className="compressor-card">
          <div className="compressor-result-header">
            <div className="compressor-result-title">
              {stats.compression_applied ? (
                <CheckCircle2 size={20} strokeWidth={1.5} color="var(--positive)" />
              ) : (
                <AlertCircle size={20} strokeWidth={1.5} color="var(--warning)" />
              )}
              <div>
                <h2>
                  {stats.compression_applied
                    ? "Compression complete"
                    : "Original file retained"}
                </h2>
                <p>{stats.message}</p>
              </div>
            </div>

            <a
              href={result.downloadUrl}
              download={result.filename}
              className="compressor-download-btn"
            >
              <Download size={16} strokeWidth={1.5} />
              Download MP4
            </a>
          </div>

          <div className="compressor-stats-grid">
            <div className="compressor-stat-box">
              <span className="compressor-stat-label">Original</span>
              <span className="compressor-stat-value">
                {formatBytes(originalBytes)}
              </span>
            </div>

            <div className="compressor-stat-box">
              <span className="compressor-stat-label">Final</span>
              <span className="compressor-stat-value">
                {formatBytes(finalBytes)}
              </span>
            </div>

            <div className="compressor-stat-box">
              <span className="compressor-stat-label">Saved</span>
              <span
                className="compressor-stat-value"
                style={{ color: savedBytes > 0 ? "var(--accent-text)" : undefined }}
              >
                -{Number(stats.saved_percentage || 0).toFixed(2)}%
              </span>
            </div>

            <div className="compressor-stat-box">
              <span className="compressor-stat-label">SSIM</span>
              <span className="compressor-stat-value">
                {formatSsim(stats.quality_score)}
              </span>
            </div>

            <div className="compressor-stat-box">
              <span className="compressor-stat-label">Encode time</span>
              <span className="compressor-stat-value">
                {stats.processing_time_seconds !== undefined &&
                stats.processing_time_seconds !== null
                  ? `${stats.processing_time_seconds}s`
                  : "—"}
              </span>
            </div>

            <div className="compressor-stat-box">
              <span className="compressor-stat-label">Output</span>
              <span className="compressor-stat-value" style={{ fontSize: "14px" }}>
                {stats.width && stats.height ? `${stats.width}x${stats.height}` : "—"}
                {stats.selected_crf ? ` · CRF ${stats.selected_crf}` : ""}
              </span>
            </div>
          </div>

          {originalBytes > 0 && (
            <div className="compressor-bar-wrap">
              <div className="compressor-bar-track">
                <div
                  className="compressor-bar-final"
                  style={{ width: `${finalPct}%` }}
                />
                <div
                  className="compressor-bar-saved"
                  style={{ width: `${savedPct}%` }}
                />
              </div>
              <div className="compressor-bar-legend">
                <span>Final {finalPct.toFixed(1)}% ({formatBytes(finalBytes)})</span>
                <span>Saved {savedPct.toFixed(1)}% ({formatBytes(savedBytes)})</span>
              </div>
            </div>
          )}

          {Array.isArray(stats.attempts) && stats.attempts.length > 0 && (
            <>
              <h3 className="compressor-attempts-title">Attempts</h3>
              <div className="compressor-table-wrap">
                <table className="compressor-table">
                  <thead>
                    <tr>
                      <th>CRF</th>
                      <th>Size</th>
                      <th>SSIM</th>
                      <th>Time</th>
                      <th>Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.attempts.map((attempt, index) => (
                      <tr key={`${attempt.crf}-${index}`}>
                        <td className="mono-cell">{attempt.crf}</td>
                        <td className="mono-cell">{formatBytes(attempt.candidate_size_bytes)}</td>
                        <td className="mono-cell">{formatSsim(attempt.quality_score)}</td>
                        <td className="mono-cell">{attempt.processing_time_seconds}s</td>
                        <td>{attempt.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {history.length > 1 && (
        <div className="compressor-card">
          <h3 className="compressor-attempts-title">Session runs</h3>
          <div className="compressor-table-wrap">
            <table className="compressor-table">
              <thead>
                <tr>
                  <th>File</th>
                  <th>Original</th>
                  <th>Final</th>
                  <th>Saved</th>
                  <th>SSIM</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item) => (
                  <tr key={item.id}>
                    <td>{item.originalName}</td>
                    <td className="mono-cell">{formatBytes(item.stats.original_size_bytes)}</td>
                    <td className="mono-cell">{formatBytes(item.stats.compressed_size_bytes)}</td>
                    <td
                      className="mono-cell"
                      style={{ color: item.stats.saved_bytes > 0 ? "var(--accent-text)" : undefined }}
                    >
                      -{Number(item.stats.saved_percentage || 0).toFixed(2)}%
                    </td>
                    <td className="mono-cell">{formatSsim(item.stats.quality_score)}</td>
                    <td className="mono-cell">
                      {item.stats.processing_time_seconds !== undefined &&
                      item.stats.processing_time_seconds !== null
                        ? `${item.stats.processing_time_seconds}s`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
