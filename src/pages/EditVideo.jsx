import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { Save, Film, ArrowLeft } from "lucide-react";
import { getAdminVideo, getCategories, updateVideo } from "../services/api";
import "../styles/admin.css";
import "../styles/edit-video.css";

export default function EditVideo() {

  const { videoId } = useParams();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [categories, setCategories] = useState([]);
  const [thumbnail, setThumbnail] = useState("");
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadVideo() {
      setLoading(true);
      setLoaded(false);
      setError("");

      try {
        const [videoData, categoryData] = await Promise.all([
          getAdminVideo(videoId),
          getCategories()
        ]);

        if (!active) return;

        const video = videoData.video;
        setTitle(video.title || "");
        setDescription(video.description || "");
        setCategoryId(String(video.category_id ?? ""));
        setThumbnail(video.thumbnail_url || "");
        setCategories(categoryData.categories || []);
        setLoaded(true);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadVideo();

    return () => {
      active = false;
    };
  }, [videoId]);

  async function handleUpdate(event) {
    event.preventDefault();

    if (!title.trim() || !categoryId) {
      setError("Enter a title and select a category");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const result = await updateVideo(videoId, {
        title: title.trim(),
        description: description.trim(),
        category_id: Number(categoryId)
      });

      if (result.status !== "success") {
        throw new Error("Unable to update video");
      }

      navigate("/admin/manage-videos", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-header">
        <h1>Edit video</h1>
        <p>Update title, description, or category</p>
      </div>

      {loading ? (
        <div className="edit-loading">Loading video details</div>
      ) : !loaded ? (
        <div className="upload-form">
          <div className="admin-error">{error || "Unable to load video"}</div>
          <Link to="/admin/manage-videos" className="edit-back">
            <ArrowLeft size={16} strokeWidth={1.5} />
            Back to manage videos
          </Link>
        </div>
      ) : (
        <form className="upload-form" onSubmit={handleUpdate}>
          <div className="edit-thumbnail">
            {thumbnail ? (
              <img
                src={thumbnail}
                alt={title}
                onError={() => setThumbnail("")}
              />
            ) : (
              <Film size={24} strokeWidth={1.5} />
            )}
          </div>

          <div className="form-field">
            <label htmlFor="edit-title">Title</label>
            <input
              id="edit-title"
              type="text"
              value={title}
              maxLength={200}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="edit-description">Description</label>
            <textarea
              id="edit-description"
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="edit-category">Category</label>
            <select
              id="edit-category"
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

          {error && <div className="admin-error">{error}</div>}

          <div className="form-actions">
            <button type="submit" className="admin-btn" disabled={saving}>
              <Save size={16} strokeWidth={1.5} />
              {saving ? "Saving" : "Save changes"}
            </button>

            <Link to="/admin/manage-videos" className="admin-btn-secondary">
              Cancel
            </Link>
          </div>
        </form>
      )}
    </div>
  );
}
