
import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { ShieldCheck, SearchX } from "lucide-react";

import VideoCard from "../components/VideoCard";

import {
  getVideos,
  getCategories
} from "../services/api";

function Home() {

  const [videos, setVideos] = useState([]);
  const [categories, setCategories] = useState(["All"]);

  const [selectedCategory, setSelectedCategory] =
    useState("All");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchParams] = useSearchParams();

  const searchQuery = searchParams.get("search") || "";

  const searchText = searchQuery.trim().toLowerCase();

  // Fetch videos and categories
  useEffect(() => {

    let active = true;

    async function loadData() {

      try {

        setLoading(true);
        setError("");

        const [videoData, categoryData] =
          await Promise.all([
            getVideos(),
            getCategories()
          ]);

        if (!active) return;

        setVideos(videoData.videos || []);

        setCategories([
          "All",
          ...(categoryData.categories || [])
            .map(category => category.name)
        ]);

      } catch (error) {

        if (active) {
          setError(
            error.message || "Failed to load videos."
          );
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

  // Filter videos by category and search
  const filteredVideos = videos.filter(video => {

    const matchesCategory =
      selectedCategory === "All" ||
      video.categories?.name === selectedCategory;

    const matchesSearch =
      (video.title || "")
        .toLowerCase().includes(searchText) ||

      (video.description || "")
        .toLowerCase().includes(searchText) ||

      (video.categories?.name || "")
        .toLowerCase().includes(searchText);

    return matchesCategory && matchesSearch;

  });

  return (

    <div className="home">

      {/* Hero Section */}
      {!searchText && (

        <section className="hero">

          <div className="hero-badge">

            <ShieldCheck size={18} />

            Private Streaming Platform

          </div>

          <h1>Welcome to StreamVault</h1>

          <p>
            Discover and enjoy your exclusive video
            collection in one place.
          </p>

          <button
            className="primary-button"
            onClick={() =>
              document.getElementById("videos")
                .scrollIntoView({ behavior: "smooth" })
            }
          >

            Explore Videos

          </button>

        </section>

      )}

      {/* Dynamic Categories */}
      <section className="categories">

        {categories.map(category => (

          <button
            key={category}
            className={
              selectedCategory === category
                ? "category active-category"
                : "category"
            }
            onClick={() =>
              setSelectedCategory(category)
            }
          >

            {category}

          </button>

        ))}

      </section>

      {/* Actual Videos */}
      <section id="videos">

        <h2 className="section-title">

          {searchText
            ? `Search Results for "${searchQuery}"`
            : selectedCategory === "All"
              ? "Featured Videos"
              : selectedCategory + " Videos"}

        </h2>

        {/* Search Result Count */}
        {searchText && !loading && !error && (

          <p className="search-result-count">

            {filteredVideos.length} video(s) found

          </p>

        )}

        {/* Loading Message */}
        {loading && (

          <div className="library-message">
            Loading videos...
          </div>

        )}

        {/* Error Message */}
        {!loading && error && (

          <div className="library-message library-error">
            {error}
          </div>

        )}

        {/* Empty Results */}
        {!loading &&
          !error &&
          filteredVideos.length === 0 && (

            <div className="library-message empty-search">

              <SearchX size={48} />

              <h3>
                {searchText
                  ? "No matching videos found"
                  : "No videos available"}
              </h3>

              <p>
                {searchText
                  ? "Try searching with another keyword."
                  : "No videos available in this category."}
              </p>

            </div>

        )}

        {/* Video Grid */}
        {!loading && !error && (

          <div className="video-grid">

            {filteredVideos.map(video => (

              <VideoCard
                key={video.id}
                video={video}
              />

            ))}

          </div>

        )}

      </section>

    </div>

  );
}

export default Home;
