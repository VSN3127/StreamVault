import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import VideoCard from "../components/VideoCard";

const videos = [
  {
    id: 1,
    title: "Explore the Mountains",
    category: "Travel",
    duration: "12:30",
    thumbnail: "https://picsum.photos/id/29/600/350"
  },
  {
    id: 2,
    title: "Introduction to Technology",
    category: "Technology",
    duration: "18:45",
    thumbnail: "https://picsum.photos/id/180/600/350"
  },
  {
    id: 3,
    title: "Beautiful Nature",
    category: "Nature",
    duration: "10:20",
    thumbnail: "https://picsum.photos/id/28/600/350"
  },
  {
    id: 4,
    title: "Creative Photography",
    category: "Education",
    duration: "22:15",
    thumbnail: "https://picsum.photos/id/250/600/350"
  },
  {
    id: 5,
    title: "Adventure Journey",
    category: "Travel",
    duration: "15:40",
    thumbnail: "https://picsum.photos/id/1036/600/350"
  },
  {
    id: 6,
    title: "Learning New Skills",
    category: "Education",
    duration: "25:10",
    thumbnail: "https://picsum.photos/id/20/600/350"
  }
];

const categories = [
  "All",
  "Education",
  "Technology",
  "Travel",
  "Nature"
];

function Home() {

  const [selectedCategory, setSelectedCategory] =
    useState("All");

  const filteredVideos =
    selectedCategory === "All"
      ? videos
      : videos.filter(
          video => video.category === selectedCategory
        );

  return (
    <div className="home">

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

      <section id="videos">

        <h2 className="section-title">
          Featured Videos
        </h2>

        <div className="video-grid">

          {filteredVideos.map(video => (
            <VideoCard
              key={video.id}
              video={video}
            />
          ))}

        </div>

      </section>

    </div>
  );
}

export default Home;