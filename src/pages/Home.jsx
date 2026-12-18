
import { useState, useEffect } from "react";
import { ShieldCheck } from "lucide-react";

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

  // Fetch videos and categories from backend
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

  // Filter videos by selected category
  const filteredVideos =
    selectedCategory === "All"
      ? videos
      : videos.filter(
          video =>
            video.categories?.name === selectedCategory
        );

  return (

    <div className="home">

      {/* Hero Section */}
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

          {selectedCategory === "All"
            ? "Featured Videos"
            : selectedCategory + " Videos"}

        </h2>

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

        {/* Empty Library */}
        {!loading &&
          !error &&
          filteredVideos.length === 0 && (

            <div className="library-message">
              No videos available in this category.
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
