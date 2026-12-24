import { useEffect, useState } from "react";
import VideoCard from "../components/VideoCard";
import { getVideos } from "../services/api";

export default function AllVideos() {

  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    getVideos()
      .then((data) => {
        if (active) setVideos(data.videos || []);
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

  const countLabel = `${videos.length} ${videos.length === 1 ? "video" : "videos"}`;

  return (
    <div className="content-page">
      <div className="page-heading">
        <h1>All videos</h1>
        <p>Complete private library ordered by upload date</p>
      </div>

      {loading && <div className="library-message">Loading videos</div>}
      {error && <div className="library-message library-error">{error}</div>}

      {!loading && !error && (
        <>
          <p className="page-count">{countLabel}</p>

          {videos.length === 0 ? (
            <div className="library-message">No videos available</div>
          ) : (
            <div className="video-grid">
              {videos.map((video) => (
                <VideoCard key={video.id} video={video} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
