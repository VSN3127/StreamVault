
import {
  Mail,
  MessageCircle,
  ShieldCheck,
  HelpCircle
} from "lucide-react";

export default function Contact() {

  return (

    <div className="content-page">

      <div className="page-heading">
        <Mail size={32} />
        <h1>Contact Us</h1>
        <p>Need help with StreamVault?</p>
      </div>

      <div className="feature-grid">

        <div className="feature-card">

          <HelpCircle size={32} />

          <h3>General Support</h3>

          <p>
            Contact your platform administrator
            for account or video playback issues.
          </p>

        </div>

        <div className="feature-card">

          <ShieldCheck size={32} />

          <h3>Security Support</h3>

          <p>
            Report unauthorized access or
            suspicious activity to the administrator.
          </p>

        </div>

        <div className="feature-card">

          <MessageCircle size={32} />

          <h3>Feedback</h3>

          <p>
            Share your suggestions to help improve
            the StreamVault experience.
          </p>

        </div>

      </div>

      <div className="info-panel">

        <h2>Support Information</h2>

        <p>
          Online support and contact submission
          are not currently available.
          Please contact your administrator directly.
        </p>

      </div>

    </div>

  );
}
