import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Upload, Film, Minimize2, CheckCircle2, BarChart3 } from "lucide-react";
import { getCategories, uploadVideo } from "../services/api";
import { formatBytes, formatSsim } from "../utils/formatters";
import "../styles/admin.css";

const QUALITY_OPTIONS = [
  {
    value: 16,
    label: "High quality (CRF 16)",
    hint: "Minimal loss, largest output size"
  },
  {
    value: 18,
    label: "Balanced (CRF 18)",
    hint: "Visually lossless with strong savings"
  },
  {
    value: 23,
    label: "Max savings (CRF 23)",
    hint: "Smallest output size, SSIM-checked"
  }
];

export default function AddVideo() {

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [categories, setCategories] = useState([]);
  const [video, setVideo] = useState(null);
  const [compressionEnabled, setCompressionEnabled] = useState(true);
  const [compressionQuality, setCompressionQuality] = useState(18);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [compressionReport, setCompressionReport] = useState(null);

  useEffect(() => {
    getCategories()
      .then((data) => setCategories(data.categories))
      .catch((err) => setError(err.message));
  }, []);

  async function handleUpload(e) {
    e.preventDefault();
    const form = e.currentTarget;

    setError("");
    setSuccess("");
    setCompressionReport(null);

    if (!title.trim() || !categoryId || !video) {
      setError("Fill in all required fields");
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
    formData.append("title", title.trim());
    formData.append("description", description);
    formData.append("category_id", categoryId);
    formData.append("compression_enabled", String(compressionEnabled));
    formData.append("compression_quality", String(compressionQuality));
    formData.append("video", video);

    setUploading(true);

    try {
      const result = await uploadVideo(formData);
      setSuccess(result.message);
      setCompressionReport(result.compression || null);
      setTitle("");
      setDescription("");
      setCategoryId("");
      setVideo(null);
      setCompressionEnabled(true);
      setCompressionQuality(18);
      form.reset();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-header">
        <h1>Upload video</h1>
        <p>Add an MP4 file to the private library with adaptive compression</p>
      </div>

      <form className="upload-form" onSubmit={handleUpload}>
        {error && <div className="admin-error">{error}</div>}
        {success && <div className="admin-success">{success}</div>}

        {compressionReport && (
          <div className="compression-report">
            <div className="compression-report-title">
              <CheckCircle2 size={16} strokeWidth={1.5} />
              <span>
                {compressionReport.compression_applied
                  ? "Compression applied"
                  : "Original file retained"}
              </span>
            </div>

            <p className="compression-report-msg">
              {compressionReport.message}
            </p>

            <div className="compression-report-grid">
              <div>
                <span className="report-label">Original</span>
                <strong>{formatBytes(compressionReport.original_size_bytes)}</strong>
              </div>
              <div>
                <span className="report-label">Final</span>
                <strong>{formatBytes(compressionReport.compressed_size_bytes)}</strong>
              </div>
              <div>
                <span className="report-label">Saved</span>
                <strong className="accent-teal">
                  -{Number(compressionReport.saved_percentage || 0).toFixed(2)}%
                </strong>
              </div>
              <div>
                <span className="report-label">SSIM</span>
                <strong>{formatSsim(compressionReport.quality_score)}</strong>
              </div>
              {compressionReport.processing_time_seconds !== undefined &&
                compressionReport.processing_time_seconds !== null && (
                  <div>
                    <span className="report-label">Time</span>
                    <strong>{compressionReport.processing_time_seconds}s</strong>
                  </div>
                )}
              {compressionReport.selected_crf && (
                <div>
                  <span className="report-label">CRF</span>
                  <strong>{compressionReport.selected_crf}</strong>
                </div>
              )}
            </div>

            <div className="compression-report-links">
              <Link to="/admin/compression-stats" className="report-link">
                <BarChart3 size={14} strokeWidth={1.5} />
                Compression stats
              </Link>
              <Link to="/admin/manage-videos" className="report-link">
                <Film size={14} strokeWidth={1.5} />
                Manage videos
              </Link>
            </div>
          </div>
        )}

        <div className="form-field">
          <label htmlFor="video-title">Title</label>
          <input
            id="video-title"
            type="text"
            placeholder="Video title"
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="video-description">Description</label>
          <textarea
            id="video-description"
            placeholder="Optional description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
          />
        </div>

        <div className="form-field">
          <label htmlFor="video-category">Category</label>
          <select
            id="video-category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required
          >
            <option value="">Select category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <div className="compression-panel">
          <div className="compression-panel-header">
            <div className="compression-panel-title">
              <Minimize2 size={16} strokeWidth={1.5} />
              <span>Adaptive H.264 compression</span>
            </div>

            <label className="compression-toggle">
              <input
                type="checkbox"
                checked={compressionEnabled}
                onChange={(e) => setCompressionEnabled(e.target.checked)}
              />
              <span>{compressionEnabled ? "Enabled" : "Off"}</span>
            </label>
          </div>

          {compressionEnabled && (
            <div className="compression-quality-select">
              <label htmlFor="compression-quality">Target quality</label>
              <select
                id="compression-quality"
                value={compressionQuality}
                onChange={(e) => setCompressionQuality(Number(e.target.value))}
              >
                {QUALITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <small>
                {QUALITY_OPTIONS.find((opt) => opt.value === compressionQuality)?.hint}.
                {" "}Original file is retained automatically if size does not drop or SSIM falls below 0.98.
              </small>
            </div>
          )}
        </div>

        <div className="form-field">
          <label>MP4 file</label>
          <div className="video-upload-box">
            <Film size={24} strokeWidth={1.5} />
            <p>Choose an MP4 video</p>
            <small>Max 50 MB</small>
            <input
              type="file"
              accept="video/mp4,.mp4"
              onChange={(e) => setVideo(e.target.files[0] || null)}
              required
            />
            {video && (
              <div className="selected-video">
                {video.name} · {formatBytes(video.size)}
              </div>
            )}
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="admin-btn" disabled={uploading}>
            <Upload size={16} strokeWidth={1.5} />
            {uploading
              ? compressionEnabled
                ? "Compressing and uploading"
                : "Uploading"
              : "Upload video"}
          </button>

          <Link to="/admin" className="admin-btn-secondary">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
