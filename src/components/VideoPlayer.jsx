
import { useState } from "react";

function VideoPlayer({ streamUrl }) {

  const [error, setError] = useState("");

  return (

    <div
      className="secure-player"
      onContextMenu={(event) =>
        event.preventDefault()
      }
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
