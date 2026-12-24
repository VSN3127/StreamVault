import { useState } from "react";
import { Play, Film } from "lucide-react";
import { Link } from "react-router-dom";
import { formatDuration } from "../utils/formatters";

function VideoCard({ video }) {

  const [failedUrl, setFailedUrl] = useState(null);

  return (
    <Link
      className="video-card video-card-link"
      to={`/watch/${video.id}`}
    >
      <div className="thumbnail">
        {video.thumbnail_url && failedUrl !== video.thumbnail_url ? (
          <img
            src={video.thumbnail_url}
            alt={video.title}
            loading="lazy"
            onError={() => setFailedUrl(video.thumbnail_url)}
          />
        ) : (
          <div className="default-thumbnail">
            <Film size={24} strokeWidth={1.5} />
            <span>No preview</span>
          </div>
        )}

        <div className="play-overlay">
          <Play size={24} strokeWidth={1.5} fill="currentColor" />
        </div>

        <span className="duration">
          {formatDuration(video.duration_seconds)}
        </span>
      </div>

      <div className="video-info">
        <h3>{video.title}</h3>
        <p>{video.categories?.name || "Uncategorized"}</p>
      </div>
    </Link>
  );
}

export default VideoCard;
