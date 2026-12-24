import { HelpCircle, ShieldCheck, MessageCircle } from "lucide-react";

export default function Contact() {
  return (
    <div className="content-page">
      <div className="page-heading">
        <h1>Contact</h1>
        <p>Reach your workspace administrator for access or playback issues</p>
      </div>

      <div className="feature-grid">
        <div className="feature-card">
          <HelpCircle size={18} strokeWidth={1.5} />
          <h3>Account support</h3>
          <p>Contact your administrator for role changes or playback errors.</p>
        </div>

        <div className="feature-card">
          <ShieldCheck size={18} strokeWidth={1.5} />
          <h3>Security</h3>
          <p>Report unauthorized access or account issues directly to the admin.</p>
        </div>

        <div className="feature-card">
          <MessageCircle size={18} strokeWidth={1.5} />
          <h3>Feedback</h3>
          <p>Share suggestions to improve StreamVault features and compression presets.</p>
        </div>
      </div>

      <div className="info-panel">
        <h2>Support channel</h2>
        <p>
          In-app ticket submission is not enabled in this deployment. Contact
          your StreamVault administrator directly for assistance.
        </p>
      </div>
    </div>
  );
}
