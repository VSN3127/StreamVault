
import { useEffect, useState } from "react";
import { Film } from "lucide-react";

import VideoCard from "../components/VideoCard";
import { getVideos } from "../services/api";

export default function AllVideos() {

  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {

    let active = true;

    getVideos()
      .then(data => {
        if (active) {
          setVideos(data.videos || []);
        }
      })
      .catch(err => {
        if (active) {
          setError(err.message);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };

  }, []);

  return (

    <div className="content-page">

      <div className="page-heading">
        <Film size={32} />
        <h1>All Videos</h1>
        <p>Explore your complete private video library.</p>
      </div>

      {loading && (
        <div className="library-message">
          Loading videos...
        </div>
      )}

      {error && (
        <div className="library-message library-error">
          {error}
        </div>
      )}

      {!loading && !error && (

        <>

          <p className="page-count">
            {videos.length} video(s) available
          </p>

          {videos.length === 0 && (
            <div className="library-message">
              No videos available.
            </div>
          )}

          <div className="video-grid">

            {videos.map(video => (
              <VideoCard
                key={video.id}
                video={video}
              />
            ))}

          </div>

        </>

      )}

    </div>

  );
}
