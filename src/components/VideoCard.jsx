import { Play } from "lucide-react";

function VideoCard({ video }) {
  return (
    <div className="video-card">

      <div className="thumbnail">

        <img
          src={video.thumbnail}
          alt={video.title}
        />

        <div className="play-overlay">
          <Play size={35} fill="white" />
        </div>

        <span className="duration">
          {video.duration}
        </span>

      </div>

      <div className="video-info">

        <h3>{video.title}</h3>

        <p>{video.category}</p>

      </div>

    </div>
  );
}

export default VideoCard;