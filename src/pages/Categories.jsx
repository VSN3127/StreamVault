import { useEffect, useState } from "react";
import {
  GraduationCap,
  Laptop,
  Clapperboard,
  BookOpen,
  Folder
} from "lucide-react";

import { getCategories, getVideos } from "../services/api";
import VideoCard from "../components/VideoCard";

const categoryIcons = {
  Education: GraduationCap,
  Technology: Laptop,
  Entertainment: Clapperboard,
  Tutorials: BookOpen,
  Other: Folder
};

export default function Categories() {

  const [categories, setCategories] = useState([]);
  const [videos, setVideos] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    Promise.all([getCategories(), getVideos()])
      .then(([categoryData, videoData]) => {
        if (!active) return;
        setCategories(categoryData.categories || []);
        setVideos(videoData.videos || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const selectedVideos = videos.filter(
    (video) => video.category_id === selected?.id
  );

  return (
    <div className="content-page">
      <div className="page-heading">
        <h1>Categories</h1>
        <p>Filter the library by topic</p>
      </div>

      {loading && <div className="library-message">Loading categories</div>}
      {error && <div className="library-message library-error">{error}</div>}

      {!loading && !error && (
        <>
          <div className="category-grid">
            {categories.map((category) => {
              const Icon = categoryIcons[category.name] || Folder;
              const count = videos.filter(
                (video) => video.category_id === category.id
              ).length;

              return (
                <button
                  key={category.id}
                  type="button"
                  className={
                    selected?.id === category.id
                      ? "category-card selected"
                      : "category-card"
                  }
                  onClick={() => setSelected(category)}
                >
                  <Icon size={18} strokeWidth={1.5} />
                  <h3>{category.name}</h3>
                  <p>{count} {count === 1 ? "video" : "videos"}</p>
                </button>
              );
            })}
          </div>

          {selected && (
            <section className="category-results">
              <h2 className="section-title">{selected.name}</h2>

              {selectedVideos.length === 0 ? (
                <div className="library-message">
                  No videos in this category
                </div>
              ) : (
                <div className="video-grid">
                  {selectedVideos.map((video) => (
                    <VideoCard key={video.id} video={video} />
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
