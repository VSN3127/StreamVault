import "../styles/history.css";
import { useEffect, useState } from "react";
import { Clock, Trash2, Play, Film } from "lucide-react";
import { Link } from "react-router-dom";
import { getWatchHistory, clearWatchHistory } from "../services/api";
import { formatDuration, formatDateTime } from "../utils/formatters";

function HistoryThumbnail({ video }) {
  const [failedUrl, setFailedUrl] = useState(null);

  return (
    <div className="history-thumbnail">
      {video.thumbnail_url && failedUrl !== video.thumbnail_url ? (
        <img
          src={video.thumbnail_url}
          alt={video.title}
          className="history-thumbnail-image"
          loading="lazy"
          onError={() => setFailedUrl(video.thumbnail_url)}
        />
      ) : (
        <Film size={20} strokeWidth={1.5} />
      )}
    </div>
  );
}

export default function WatchHistory() {

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    getWatchHistory()
      .then((data) => {
        if (active) setHistory(data.history || []);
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

  async function handleClearHistory() {
    const confirmed = window.confirm(
      "Clear your watch history? This also removes your entries from admin viewer logs."
    );
    if (!confirmed) return;

    try {
      setClearing(true);
      setError("");
      await clearWatchHistory();
      setHistory([]);
    } catch (err) {
      setError(err.message);
    } finally {
      setClearing(false);
    }
  }

  return (
    <div className="content-page">
      <div className="history-header">
        <div className="page-heading">
          <h1>Watch history</h1>
          <p>Resume videos where you left off</p>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            className="clear-history-button"
            onClick={handleClearHistory}
            disabled={clearing}
          >
            <Trash2 size={16} strokeWidth={1.5} />
            {clearing ? "Clearing" : "Clear history"}
          </button>
        )}
      </div>

      {loading && <div className="library-message">Loading watch history</div>}
      {error && <div className="library-message library-error">{error}</div>}

      {!loading && !error && history.length === 0 && (
        <div className="empty-page">
          <Clock size={24} strokeWidth={1.5} />
          <h2>No watch history</h2>
          <p>Videos you watch will appear here</p>
          <Link to="/videos" className="page-button">
            Browse videos
          </Link>
        </div>
      )}

      {!loading && history.length > 0 && (
        <div className="history-list">
          {history.map((item) => {
            const video = item.videos;
            if (!video) return null;

            const duration = video.duration_seconds || 0;
            const progress = item.progress_seconds || 0;
            const percentage =
              duration > 0
                ? Math.min(100, Math.floor((progress / duration) * 100))
                : 0;
            const completed =
              duration > 0 && progress > 0 && progress >= duration - 1;

            return (
              <div className="history-card" key={item.video_id}>
                <HistoryThumbnail video={video} />

                <div className="history-info">
                  <h3>{video.title}</h3>
                  <p>{video.categories?.name || "Uncategorized"}</p>
                  <span className="history-date">
                    {formatDateTime(item.watched_at)}
                  </span>

                  {duration > 0 && (
                    <>
                      <div className="history-progress">
                        <div
                          className="history-progress-fill"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span className="history-percentage">
                        {percentage}% watched
                      </span>
                    </>
                  )}

                  <span className="history-time">
                    {completed ? "Completed" : formatDuration(progress)}
                    {duration > 0 ? ` / ${formatDuration(duration)}` : ""}
                  </span>
                </div>

                <Link to={`/watch/${video.id}`} className="continue-button">
                  <Play size={14} strokeWidth={1.5} fill="currentColor" />
                  {completed ? "Watch again" : "Resume"}
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
