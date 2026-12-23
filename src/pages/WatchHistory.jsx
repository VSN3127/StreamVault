import "../styles/history.css";
import { useEffect, useState } from "react";

import {
  Clock,
  Trash2,
  Play,
  Film
} from "lucide-react";

import { Link } from "react-router-dom";

import {
  getWatchHistory,
  clearWatchHistory
} from "../services/api";


// Display thumbnail with fallback
function HistoryThumbnail({ video }) {

  const [failedUrl, setFailedUrl] = useState(null);

  return (

    <div className="history-thumbnail">

      {video.thumbnail_url &&
       failedUrl !== video.thumbnail_url ? (

        <img
          src={video.thumbnail_url}
          alt={video.title}
          className="history-thumbnail-image"
          loading="lazy"
          onError={() => setFailedUrl(video.thumbnail_url)}
        />

      ) : (

        <Film size={40} />

      )}

    </div>

  );

}


export default function WatchHistory() {

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState("");


  // Load watch history
  useEffect(() => {

    let active = true;

    async function loadHistory() {

      try {

        const data = await getWatchHistory();

        if (active) {
          setHistory(data.history || []);
        }

      } catch (error) {

        if (active) {
          setError(error.message);
        }

      } finally {

        if (active) {
          setLoading(false);
        }

      }

    }

    loadHistory();

    return () => {
      active = false;
    };

  }, []);


  // Clear watch history
  async function handleClearHistory() {

    const confirmed = window.confirm(
      "Are you sure you want to clear your watch history?"
    );

    if (!confirmed) return;

    try {

      setClearing(true);
      setError("");

      await clearWatchHistory();

      setHistory([]);

    } catch (error) {

      setError(error.message);

    } finally {

      setClearing(false);

    }

  }


  // Format video duration
  function formatTime(seconds) {

    const hours = Math.floor(seconds / 3600);

    const minutes = Math.floor(
      (seconds % 3600) / 60
    );

    const remaining = seconds % 60;

    if (hours > 0) {

      return `${hours}:${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;

    }

    return `${minutes}:${String(remaining).padStart(2, "0")}`;

  }


  // Format watched date
  function formatDate(date) {

    return new Date(date).toLocaleString();

  }


  return (

    <div className="content-page">

      <div className="history-header">

        <div className="page-heading">

          <Clock size={32} />

          <h1>Watch History</h1>

          <p>
            Continue watching your recently viewed videos.
          </p>

        </div>

        {history.length > 0 && (

          <button
            className="clear-history-button"
            onClick={handleClearHistory}
            disabled={clearing}
          >

            <Trash2 size={18} />

            {clearing
              ? "Clearing..."
              : "Clear History"}

          </button>

        )}

      </div>


      {loading && (

        <div className="library-message">
          Loading watch history...
        </div>

      )}


      {error && (

        <div className="library-message library-error">
          {error}
        </div>

      )}


      {!loading && !error && history.length === 0 && (

        <div className="empty-page">

          <Clock size={60} />

          <h2>No Watch History</h2>

          <p>
            Videos you watch will appear here.
          </p>

          <Link to="/videos" className="page-button">
            Explore Videos
          </Link>

        </div>

      )}


      {!loading && (

        <div className="history-list">

          {history.map(item => {

            const video = item.videos;

            if (!video) return null;

            const duration = video.duration_seconds || 0;

            const progress = item.progress_seconds || 0;

            const percentage = duration > 0
              ? Math.min(
                  100,
                  Math.floor((progress / duration) * 100)
                )
              : 0;

            const completed =
              duration > 0 &&
              progress > 0 &&
              progress >= duration - 1;

            return (

              <div
                className="history-card"
                key={item.video_id}
              >

                <HistoryThumbnail video={video} />

                <div className="history-info">

                  <h3>{video.title}</h3>

                  <p>
                    {video.categories?.name ||
                      "Uncategorized"}
                  </p>

                  <span className="history-date">

                    Last watched: {formatDate(item.watched_at)}

                  </span>


                  {duration > 0 && (

                    <>

                      <div className="history-progress">

                        <div
                          className="history-progress-fill"
                          style={{
                            width: `${percentage}%`
                          }}
                        />

                      </div>

                      <span className="history-percentage">

                        {percentage}% watched

                      </span>

                    </>

                  )}


                  <span className="history-time">

                    {completed
                      ? "Completed"
                      : `Last position: ${formatTime(progress)}`}

                    {duration > 0 &&
                      ` / ${formatTime(duration)}`}

                  </span>

                </div>


                <Link
                  to={`/watch/${video.id}`}
                  className="continue-button"
                >

                  <Play size={18} />

                  {completed
                    ? "Watch Again"
                    : "Continue Watching"}

                </Link>

              </div>

            );

          })}

        </div>

      )}

    </div>

  );

}
