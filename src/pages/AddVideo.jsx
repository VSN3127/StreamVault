
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Upload, Film } from "lucide-react";
import { getCategories, uploadVideo } from "../services/api";
import "../styles/admin.css";

export default function AddVideo() {

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [categories, setCategories] = useState([]);
  const [video, setVideo] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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

    if (!title.trim() || !categoryId || !video) {
      setError("Please fill all required fields.");
      return;
    }

    if (video.type !== "video/mp4") {
      setError("Only MP4 videos are allowed.");
      return;
    }

    if (video.size > 50 * 1024 * 1024) {
      setError("Video size must not exceed 50 MB.");
      return;
    }

    const formData = new FormData();

    formData.append("title", title.trim());
    formData.append("description", description);
    formData.append("category_id", categoryId);
    formData.append("video", video);

    setUploading(true);

    try {

      const result = await uploadVideo(formData);

      setSuccess(result.message);
      setTitle("");
      setDescription("");
      setCategoryId("");
      setVideo(null);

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
        <Upload size={36} />
        <h1>Upload New Video</h1>
        <p>Add a video to your private library</p>
      </div>

      <form className="upload-form" onSubmit={handleUpload}>

        {error && (
          <div className="admin-error">{error}</div>
        )}

        {success && (
          <div className="admin-success">{success}</div>
        )}

        <label>Video Title *</label>

        <input
          type="text"
          placeholder="Enter video title"
          value={title}
          maxLength={200}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <label>Description</label>

        <textarea
          placeholder="Enter video description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
        />

        <label>Category *</label>

        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          required
        >
          <option value="">Select Category</option>

          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}

        </select>

        <label>Video File *</label>

        <div className="video-upload-box">

          <Film size={42} />

          <p>Select an MP4 video</p>
          <small>Maximum file size: 50 MB</small>

          <input
            type="file"
            accept="video/mp4,.mp4"
            onChange={(e) =>
              setVideo(e.target.files[0] || null)
            }
            required
          />

          {video && (
            <div className="selected-video">
              <p>{video.name}</p>
              <small>
                {(video.size / (1024 * 1024)).toFixed(2)} MB
              </small>
            </div>
          )}

        </div>

        <button
          type="submit"
          className="admin-btn"
          disabled={uploading}
        >
          <Upload size={20} />
          {uploading ? "Uploading Video..." : "Upload Video"}
        </button>

        <Link to="/admin" className="admin-back">
          Back to Dashboard
        </Link>

      </form>

    </div>
  );
}
