
import { useEffect, useState } from "react";

import {
  Routes,
  Route,
  Navigate,
  Outlet
} from "react-router-dom";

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

import AllVideos from "./pages/AllVideos";
import Categories from "./pages/Categories";
import WatchHistory from "./pages/WatchHistory";
import About from "./pages/About";
import Contact from "./pages/Contact";

// Services and Context
import { checkBackend } from "./services/api";
import { useAuth } from "./context/AuthContext";

import "./index.css";

// Common Website Layout
function MainLayout() {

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

          <Outlet />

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

      {/* Login */}
      <Route
        path="/login"
        element={
          user
            ? <Navigate to="/" replace />
            : <Login />
        }
      />

      {/* Signup */}
      <Route
        path="/signup"
        element={
          user
            ? <Navigate to="/" replace />
            : <Signup />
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

      {/* Protected Main Pages */}
      <Route
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >

        <Route path="/" element={<Home />} />

        <Route path="/videos" element={<AllVideos />} />

        <Route path="/categories" element={<Categories />} />

        <Route path="/history" element={<WatchHistory />} />

        <Route path="/about" element={<About />} />

        <Route path="/contact" element={<Contact />} />

      </Route>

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

      {/* Watch Video */}
      <Route
        path="/watch/:videoId"
        element={
          <ProtectedRoute>
            <WatchVideo />
          </ProtectedRoute>
        }
      />

      {/* Invalid URL */}
      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />

    </Routes>

  );
}

export default App;
