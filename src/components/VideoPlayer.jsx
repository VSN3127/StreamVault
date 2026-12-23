
import { useRef, useState } from "react";

function VideoPlayer({
  streamUrl,
  initialProgress = 0,
  onProgress
}) {

  const [error, setError] = useState("");

  const lastSaved = useRef(0);
  const hasPlayed = useRef(false);
  const restored = useRef(false);


  // Resume video from saved position
  function handleLoadedMetadata(event) {

    const video = event.currentTarget;

    if (restored.current) return;

    restored.current = true;

    if (
      initialProgress > 0 &&
      initialProgress < video.duration - 2
    ) {
      video.currentTime = initialProgress;
    }

  }


  // Save current playback position
  function saveProgress(video) {

    if (!hasPlayed.current) return;

    if (!Number.isFinite(video.currentTime)) return;

    lastSaved.current = Date.now();

    onProgress?.(
      Math.floor(video.currentTime)
    );

  }


  // Save progress every 5 seconds
  function handleTimeUpdate(event) {

    const video = event.currentTarget;

    if (
      !video.paused &&
      Date.now() - lastSaved.current >= 5000
    ) {
      saveProgress(video);
    }

  }


  return (

    <div
      className="secure-player"
      onContextMenu={event => event.preventDefault()}
    >

      <video

        className="video-element"

        src={streamUrl}

        controls

        controlsList="nodownload noremoteplayback"

        disablePictureInPicture

        disableRemotePlayback

        playsInline

        preload="metadata"

        onLoadedMetadata={handleLoadedMetadata}

        onPlay={event => {
          hasPlayed.current = true;
          saveProgress(event.currentTarget);
        }}

        onTimeUpdate={handleTimeUpdate}

        onPause={event =>
          saveProgress(event.currentTarget)
        }

        onSeeked={event =>
          saveProgress(event.currentTarget)
        }

        onEnded={event =>
          saveProgress(event.currentTarget)
        }

        onError={() =>
          setError(
            "Unable to play video. Please reload the page."
          )
        }

      />

      {error && (

        <div className="library-error">
          {error}
        </div>

      )}

    </div>

  );
}

export default VideoPlayer;
