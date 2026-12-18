
import { Play, Film } from "lucide-react";
import { Link } from "react-router-dom";

function VideoCard({ video }) {

  function formatDuration(seconds) {

    if (!seconds || seconds <= 0) {
      return "--:--";
    }

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${minutes}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  }

  return (

    <Link
      className="video-card video-card-link"
      to={`/watch/${video.id}`}
    >

      <div className="thumbnail">

        <div className="default-thumbnail">

          <Film size={55} />

          <span>StreamVault</span>

        </div>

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
