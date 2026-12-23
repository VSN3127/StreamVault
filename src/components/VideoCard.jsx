
import { useState } from "react";
import { Play, Film } from "lucide-react";
import { Link } from "react-router-dom";

function VideoCard({ video }) {

  const [failedUrl, setFailedUrl] = useState(null);

  function formatDuration(seconds) {

    if (!seconds || seconds <= 0) {
      return "--:--";
    }

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;

    if (hours > 0) {
      return `${hours}:${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
    }

    return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
  }

  return (

    <Link
      className="video-card video-card-link"
      to={`/watch/${video.id}`}
    >

      <div className="thumbnail">

        {video.thumbnail_url &&
         failedUrl !== video.thumbnail_url ? (

          <img
            src={video.thumbnail_url}
            alt={video.title}
            className="video-thumbnail-image"
            loading="lazy"
            onError={() => setFailedUrl(video.thumbnail_url)}
          />

        ) : (

          <div className="default-thumbnail">

            <Film size={55} />

            <span>StreamVault</span>

          </div>

        )}

        <div className="play-overlay">

          <Play size={35} fill="white" />

        </div>

        <span className="duration">

          {formatDuration(video.duration_seconds)}

        </span>

      </div>

      <div className="video-info">

        <h3>{video.title}</h3>

        <p>
          {video.categories?.name || "Uncategorized"}
        </p>

      </div>

    </Link>

  );

}

export default VideoCard;
