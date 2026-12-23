
import {
  Info,
  ShieldCheck,
  Lock,
  Film,
  Users
} from "lucide-react";

export default function About() {

  return (

    <div className="content-page">

      <div className="page-heading">
        <Info size={32} />
        <h1>About StreamVault</h1>
        <p>Your private video streaming platform.</p>
      </div>

      <div className="info-panel">

        <h2>What is StreamVault?</h2>

        <p>
          StreamVault is a private video streaming
          web application designed to provide
          controlled access to video content.
          Registered users can explore and watch
          videos uploaded by authorized administrators.
        </p>

      </div>

      <div className="feature-grid">

        <div className="feature-card">
          <ShieldCheck size={32} />
          <h3>Authenticated Access</h3>
          <p>Only authenticated users can access videos.</p>
        </div>

        <div className="feature-card">
          <Lock size={32} />
          <h3>Private Storage</h3>
          <p>Videos are stored in private cloud storage.</p>
        </div>

        <div className="feature-card">
          <Film size={32} />
          <h3>Video Streaming</h3>
          <p>Watch videos directly inside the platform.</p>
        </div>

        <div className="feature-card">
          <Users size={32} />
          <h3>Role Management</h3>
          <p>Separate permissions for users and administrators.</p>
        </div>

      </div>

      <div className="info-panel">

        <h2>Technology Used</h2>

        <div className="technology-tags">

          <span>React JS</span>
          <span>Python</span>
          <span>FastAPI</span>
          <span>Supabase</span>
          <span>PostgreSQL</span>
          <span>Cloud Storage</span>

        </div>

      </div>

    </div>

  );
}
