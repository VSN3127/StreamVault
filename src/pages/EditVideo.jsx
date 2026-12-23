
import { useEffect, useState } from "react";

import {
  Link,
  useParams,
  useNavigate
} from "react-router-dom";

import {
  Pencil,
  Save,
  Film,
  ArrowLeft
} from "lucide-react";

import {
  getAdminVideo,
  getCategories,
  updateVideo
} from "../services/api";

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


  // Load existing video details
  useEffect(() => {

    let active = true;

    async function loadVideo() {

      setLoading(true);
      setLoaded(false);
      setError("");

      try {

        const [videoData, categoryData] =
          await Promise.all([
            getAdminVideo(videoId),
            getCategories()
          ]);

        if (!active) return;

        const video = videoData.video;

        setTitle(video.title || "");

        setDescription(
          video.description || ""
        );

        setCategoryId(
          String(video.category_id ?? "")
        );

        setThumbnail(
          video.thumbnail_url || ""
        );

        setCategories(
          categoryData.categories || []
        );

        setLoaded(true);

      } catch (error) {

        if (active) {
          setError(error.message);
        }

      } finally {

        if (active) {
          setLoading(false);
        }

      }

    }

    loadVideo();

    return () => {
      active = false;
    };

  }, [videoId]);


  // Save updated video details
  async function handleUpdate(event) {

    event.preventDefault();

    if (!title.trim() || !categoryId) {

      setError(
        "Please enter title and select category."
      );

      return;

    }

    try {

      setSaving(true);
      setError("");

      const videoData = {

        title: title.trim(),

        description: description.trim(),

        category_id: Number(categoryId)

      };

      const result = await updateVideo(
        videoId,
        videoData
      );

      if (result.status !== "success") {

        throw new Error(
          "Unable to update video"
        );

      }

      navigate(
        "/admin/manage-videos",
        { replace: true }
      );

    } catch (error) {

      setError(error.message);

    } finally {

      setSaving(false);

    }

  }


  return (

    <div className="admin-page">

      <div className="admin-header">

        <Pencil size={36} />

        <h1>Edit Video</h1>

        <p>
          Update your video information.
        </p>

      </div>


      {loading ? (

        <div className="edit-loading">

          Loading video details...

        </div>

      ) : !loaded ? (

        <div className="upload-form">

          <div className="admin-error">
            {error || "Unable to load video"}
          </div>

          <Link
            to="/admin/manage-videos"
            className="admin-back"
          >
            Back to Manage Videos
          </Link>

        </div>

      ) : (

        <form
          className="upload-form"
          onSubmit={handleUpdate}
        >

          {/* Existing thumbnail */}
          <div className="edit-thumbnail">

            {thumbnail ? (

              <img
                src={thumbnail}
                alt={title}
                onError={() => setThumbnail("")}
              />

            ) : (

              <Film size={50} />

            )}

          </div>


          {/* Video title */}
          <label htmlFor="edit-title">
            Video Title
          </label>

          <input
            id="edit-title"
            type="text"
            value={title}
            maxLength={200}
            onChange={event =>
              setTitle(event.target.value)
            }
            required
          />


          {/* Description */}
          <label htmlFor="edit-description">
            Description
          </label>

          <textarea
            id="edit-description"
            rows={5}
            value={description}
            onChange={event =>
              setDescription(event.target.value)
            }
          />


          {/* Category */}
          <label htmlFor="edit-category">
            Category
          </label>

          <select
            id="edit-category"
            value={categoryId}
            onChange={event =>
              setCategoryId(event.target.value)
            }
            required
          >

            <option value="">
              Select Category
            </option>

            {categories.map(category => (

              <option
                key={category.id}
                value={category.id}
              >

                {category.name}

              </option>

            ))}

          </select>


          {error && (

            <div className="admin-error">

              {error}

            </div>

          )}


          <button
            type="submit"
            className="admin-btn"
            disabled={saving}
          >

            <Save size={20} />

            {saving
              ? "Saving Changes..."
              : "Save Changes"}

          </button>


          <Link
            to="/admin/manage-videos"
            className="edit-back"
          >

            <ArrowLeft size={18} />

            Cancel & Back to Manage Videos

          </Link>

        </form>

      )}

    </div>

  );

}
