import { ShieldCheck, Lock, Film, Minimize2 } from "lucide-react";

export default function About() {
  return (
    <div className="content-page">
      <div className="page-heading">
        <h1>About StreamVault</h1>
        <p>Private video streaming and adaptive MP4 compression workspace</p>
      </div>

      <div className="info-panel">
        <h2>Overview</h2>
        <p>
          StreamVault gives authorized members private access to uploaded videos
          through short-lived signed URLs, tracks playback progress per account,
          and provides adaptive H.264 MP4 compression verified with SSIM before
          keeping the smaller file.
        </p>
      </div>

      <div className="feature-grid">
        <div className="feature-card">
          <ShieldCheck size={18} strokeWidth={1.5} />
          <h3>Authenticated access</h3>
          <p>Every stream and API endpoint requires a verified session token.</p>
        </div>

        <div className="feature-card">
          <Lock size={18} strokeWidth={1.5} />
          <h3>Private storage</h3>
          <p>Videos and thumbnails sit in private Supabase buckets with 30-minute signed URLs.</p>
        </div>

        <div className="feature-card">
          <Minimize2 size={18} strokeWidth={1.5} />
          <h3>Adaptive compression</h3>
          <p>FFmpeg libx264 compression with SSIM verification of 0.98 or higher.</p>
        </div>

        <div className="feature-card">
          <Film size={18} strokeWidth={1.5} />
          <h3>Viewer tracking</h3>
          <p>Administrators can inspect who watched each video and their progress.</p>
        </div>
      </div>

      <div className="info-panel">
        <h2>Stack</h2>
        <div className="technology-tags">
          <span>React 19</span>
          <span>Vite</span>
          <span>FastAPI</span>
          <span>FFmpeg</span>
          <span>Supabase</span>
          <span>PostgreSQL</span>
        </div>
      </div>
    </div>
  );
}
