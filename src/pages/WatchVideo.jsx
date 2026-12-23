
import { useEffect, useState, useRef } from "react";
import { useParams, Link } from "react-router-dom";

import {
  ArrowLeft,
  ShieldCheck,
  Film,
  History
} from "lucide-react";

import Navbar from "../components/Navbar";
import VideoPlayer from "../components/VideoPlayer";

import {
  getVideoStream,
  getVideoProgress,
  saveVideoProgress
} from "../services/api";

function WatchVideo() {

  const { videoId } = useParams();

  const [video, setVideo] = useState(null);
  const [streamUrl, setStreamUrl] = useState("");
  const [initialProgress, setInitialProgress] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [progressError, setProgressError] = useState("");

  const saveQueue = useRef(Promise.resolve());


  // Load video and saved playback position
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

        const [videoData, progressData] =
          await Promise.all([
            getVideoStream(videoId),
            getVideoProgress(videoId).catch(() => ({
              progress_seconds: 0,
              failed: true
            }))
          ]);

        if (!active) return;

        setVideo(videoData.video);
        setStreamUrl(videoData.stream_url);

        setInitialProgress(
          progressData.progress_seconds || 0
        );

        if (progressData.failed) {
          setProgressError(
            "Unable to load saved playback position."
          );
        }

      } catch (error) {

        if (active) {
          setError(
            error.message || "Unable to load video."
          );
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


  // Save progress in request order
  function handleProgress(seconds) {

    saveQueue.current = saveQueue.current
      .then(async () => {

        await saveVideoProgress(videoId, seconds);

        setProgressError("");

      })
      .catch(error => {

        console.error(
          "Progress save error:",
          error.message
        );

        setProgressError(
          "Unable to save playback progress."
        );

      });

  }


  // Format playback time
  function formatTime(seconds) {

    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;

    return `${minutes}:${String(remaining).padStart(2, "0")}`;

  }


  return (

    <div className="watch-page">

      <Navbar />

      <main className="watch-container">

        <Link to="/" className="watch-back">

          <ArrowLeft size={20} />

          Back to Home

        </Link>

        {loading && (

          <div className="library-message">
            Loading secure video...
          </div>

        )}

        {!loading && error && (

          <div className="library-message library-error">
            {error}
          </div>

        )}

        {!loading && !error && video && (

          <>

            <div className="watch-security">

              <ShieldCheck size={18} />

              Private Video Streaming

            </div>

            {initialProgress > 0 && (

              <div className="resume-message">

                <History size={18} />

                Last saved position: {formatTime(initialProgress)}

              </div>

            )}

            <VideoPlayer

              key={videoId}

              streamUrl={streamUrl}

              initialProgress={initialProgress}

              onProgress={handleProgress}

            />

            {progressError && (

              <p className="library-error">
                {progressError}
              </p>

            )}

            <div className="watch-details">

              <h1>{video.title}</h1>

              <div className="watch-category">

                <Film size={18} />

                {video.categories?.name ||
                  "Uncategorized"}

              </div>

              <h3>Description</h3>

              <p>

                {video.description ||
                  "No description available."}

              </p>

            </div>

          </>

        )}

      </main>

    </div>

  );
}

export default WatchVideo;
