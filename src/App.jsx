import { useEffect, useState } from "react";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import Home from "./pages/Home";
import { checkBackend } from "./services/api";
import "./index.css";

function App() {

  const [backendStatus, setBackendStatus] =
    useState("Connecting...");

  useEffect(() => {

    checkBackend()
      .then(data => {
        if (data.status === "healthy") {
          setBackendStatus("Connected");
        } else {
          setBackendStatus("Unexpected response");
        }
      })
      .catch(error => {
        console.error(error);
        setBackendStatus("Disconnected");
      });

  }, []);

  return (
    <div className="app">

      <Navbar />

      <div className="layout">

        <Sidebar />

        <main className="main-content">

          <div className="backend-status">

            <span
              className={
                backendStatus === "Connected"
                  ? "status-online"
                  : "status-offline"
              }
            />

            Backend: {backendStatus}

          </div>

          <Home />

        </main>

      </div>

    </div>
  );
}

export default App;