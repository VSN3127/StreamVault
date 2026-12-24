import { useEffect, useState, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, ShieldCheck, Film, History } from "lucide-react";

import Navbar from "../components/Navbar";
import VideoPlayer from "../components/VideoPlayer";
import {
  getVideoStream,
  getVideoProgress,
  saveVideoProgress
} from "../services/api";
import { formatDuration } from "../utils/formatters";

function WatchVideo() {

  const { videoId } = useParams();

  const [video, setVideo] = useState(null);
  const [streamUrl, setStreamUrl] = useState("");
  const [initialProgress, setInitialProgress] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [progressError, setProgressError] = useState("");

  const saveQueue = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;

    async function loadVideo() {
      try {
        setLoading(true);
        setError("");
        setProgressError("");
        setVideo(null);
        setStreamUrl("");
        setInitialProgress(0);

        const [videoData, progressData] = await Promise.all([
          getVideoStream(videoId),
          getVideoProgress(videoId).catch(() => ({
            progress_seconds: 0,
            failed: true
          }))
        ]);

        if (!active) return;

        setVideo(videoData.video);
        setStreamUrl(videoData.stream_url);
        setInitialProgress(progressData.progress_seconds || 0);

        if (progressData.failed) {
          setProgressError("Unable to load saved playback position");
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load video");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadVideo();

    return () => {
      active = false;
    };
  }, [videoId]);

  function handleProgress(seconds) {
    saveQueue.current = saveQueue.current
      .then(async () => {
        await saveVideoProgress(videoId, seconds);
        setProgressError("");
      })
      .catch((err) => {
        console.error("Progress save error:", err.message);
        setProgressError("Unable to save playback progress");
      });
  }

  return (
    <div className="watch-page">
      <Navbar />

      <main className="watch-container">
        <Link to="/" className="watch-back">
          <ArrowLeft size={16} strokeWidth={1.5} />
          Back to library
        </Link>

        {loading && (
          <div className="library-message">Loading video stream</div>
        )}

        {!loading && error && (
          <div className="library-message library-error">{error}</div>
        )}

        {!loading && !error && video && (
          <>
            <div className="watch-security">
              <ShieldCheck size={14} strokeWidth={1.5} />
              <span>Signed private stream · expires in 30m</span>
            </div>

            {initialProgress > 0 && (
              <div className="resume-message">
                <History size={14} strokeWidth={1.5} />
                <span>Resuming from {formatDuration(initialProgress)}</span>
              </div>
            )}

            <VideoPlayer
              key={videoId}
              streamUrl={streamUrl}
              initialProgress={initialProgress}
              onProgress={handleProgress}
            />

            {progressError && (
              <div className="library-message library-error">
                {progressError}
              </div>
            )}

            <div className="watch-details">
              <h1>{video.title}</h1>

              <div className="watch-category">
                <Film size={14} strokeWidth={1.5} />
                <span>{video.categories?.name || "Uncategorized"}</span>
                {video.duration_seconds > 0 && (
                  <>
                    <span>·</span>
                    <span>{formatDuration(video.duration_seconds)}</span>
                  </>
                )}
              </div>

              <h3>Description</h3>
              <p>{video.description || "No description provided."}</p>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default WatchVideo;
