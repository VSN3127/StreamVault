
import { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

// Components
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";

// Pages
import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import AdminDashboard from "./pages/AdminDashboard";
import AddVideo from "./pages/AddVideo";
import WatchVideo from "./pages/WatchVideo";

// Services and Context
import { checkBackend } from "./services/api";
import { useAuth } from "./context/AuthContext";

// CSS
import "./index.css";


// Home Page Layout
function HomeLayout() {

  const [backendStatus, setBackendStatus] =
    useState("Connecting...");

  useEffect(() => {

    checkBackend()
      .then((data) => {

        if (data.status === "healthy") {

          setBackendStatus("Connected");

        } else {

          setBackendStatus("Unexpected response");

        }

      })
      .catch((error) => {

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


// Main Application
function App() {

  const { user, loading } = useAuth();

  if (loading) {

    return (

      <div className="auth-page">
        Loading StreamVault...
      </div>

    );

  }

  return (

    <Routes>

      {/* Login Page */}
      <Route
        path="/login"
        element={
          user
            ? <Navigate to="/" replace />
            : <Login />
        }
      />


      {/* Signup Page */}
      <Route
        path="/signup"
        element={
          user
            ? <Navigate to="/" replace />
            : <Signup />
        }
      />


      {/* Protected Home Page */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <HomeLayout />
          </ProtectedRoute>
        }
      />


      {/* Forgot Password */}
      <Route
        path="/forgot-password"
        element={<ForgotPassword />}
      />


      {/* Reset Password */}
      <Route
        path="/reset-password"
        element={<ResetPassword />}
      />


      {/* Admin Dashboard */}
      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminDashboard />
          </AdminRoute>
        }
      />


      {/* Admin Video Upload */}
      <Route
        path="/admin/add-video"
        element={
          <AdminRoute>
            <AddVideo />
          </AdminRoute>
        }
      />


      {/* Protected Watch Video Page */}
      <Route
        path="/watch/:videoId"
        element={
          <ProtectedRoute>
            <WatchVideo />
          </ProtectedRoute>
        }
      />


      {/* Invalid URL Redirect */}
      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />

    </Routes>

  );
}

export default App;
