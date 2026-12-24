import { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { SearchX } from "lucide-react";

import VideoCard from "../components/VideoCard";
import { getVideos, getCategories } from "../services/api";

function Home() {

  const [videos, setVideos] = useState([]);
  const [categories, setCategories] = useState(["All"]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get("search") || "";
  const searchText = searchQuery.trim().toLowerCase();

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        setLoading(true);
        setError("");

        const [videoData, categoryData] = await Promise.all([
          getVideos(),
          getCategories()
        ]);

        if (!active) return;

        setVideos(videoData.videos || []);
        setCategories([
          "All",
          ...(categoryData.categories || []).map((c) => c.name)
        ]);
      } catch (err) {
        if (active) {
          setError(err.message || "Failed to load videos");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      active = false;
    };
  }, []);

  const filteredVideos = videos.filter((video) => {
    const matchesCategory =
      selectedCategory === "All" ||
      video.categories?.name === selectedCategory;

    const matchesSearch =
      (video.title || "").toLowerCase().includes(searchText) ||
      (video.description || "").toLowerCase().includes(searchText) ||
      (video.categories?.name || "").toLowerCase().includes(searchText);

    return matchesCategory && matchesSearch;
  });

  const videoLabel = filteredVideos.length === 1 ? "video" : "videos";

  return (
    <div className="content-page">
      <div className="home-header">
        <div className="home-header-text">
          <h1>
            {searchText
              ? `Results for "${searchQuery}"`
              : "Video library"}
          </h1>
          <p>
            {searchText
              ? "Filtered across titles, descriptions, and categories"
              : "Private streaming collection with adaptive H.264 compression"}
          </p>
        </div>

        {!loading && !error && (
          <div className="home-meta">
            <span>{videos.length} {videos.length === 1 ? "video" : "videos"}</span>
            <span className="home-meta-dot">/</span>
            <span>{Math.max(0, categories.length - 1)} categories</span>
            <span className="home-meta-dot">/</span>
            <Link to="/compress" className="report-link">
              Compress MP4
            </Link>
          </div>
        )}
      </div>

      <section className="categories">
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            className={
              selectedCategory === category
                ? "category active-category"
                : "category"
            }
            onClick={() => setSelectedCategory(category)}
          >
            {category}
          </button>
        ))}
      </section>

      <section id="videos">
        {searchText && !loading && !error && (
          <p className="search-result-count">
            {filteredVideos.length} {videoLabel}
          </p>
        )}

        {loading && (
          <div className="library-message">Loading videos</div>
        )}

        {!loading && error && (
          <div className="library-message library-error">{error}</div>
        )}

        {!loading && !error && filteredVideos.length === 0 && (
          <div className="empty-search">
            <SearchX size={24} strokeWidth={1.5} />
            <h3>
              {searchText ? "No matching videos" : "No videos yet"}
            </h3>
            <p>
              {searchText
                ? "Try another keyword or clear the search"
                : "No videos are available in this category"}
            </p>
          </div>
        )}

        {!loading && !error && filteredVideos.length > 0 && (
          <div className="video-grid">
            {filteredVideos.map((video) => (
              <VideoCard key={video.id} video={video} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Home;
