import { Suspense, lazy, useEffect, useState } from "react";
import { Routes, Route, Navigate, Outlet } from "react-router-dom";

import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";

import { checkBackend } from "./services/api";
import { useAuth } from "./context/AuthContext";

import "./index.css";

// Code-split secondary, tool, and admin routes for faster initial load
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const AllVideos = lazy(() => import("./pages/AllVideos"));
const Categories = lazy(() => import("./pages/Categories"));
const WatchHistory = lazy(() => import("./pages/WatchHistory"));
const VideoCompressor = lazy(() => import("./pages/VideoCompressor"));
const WatchVideo = lazy(() => import("./pages/WatchVideo"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const AddVideo = lazy(() => import("./pages/AddVideo"));
const ManageVideos = lazy(() => import("./pages/ManageVideos"));
const EditVideo = lazy(() => import("./pages/EditVideo"));
const CompressionStats = lazy(() => import("./pages/CompressionStats"));
const VideoViewers = lazy(() => import("./pages/VideoViewers"));

function RouteFallback() {
  return <div className="library-message">Loading</div>;
}

function MainLayout() {

  const [backendStatus, setBackendStatus] = useState("Connecting");

  useEffect(() => {
    let active = true;

    checkBackend()
      .then((data) => {
        if (!active) return;
        setBackendStatus(
          data.status === "healthy" ? "Connected" : "Degraded"
        );
      })
      .catch(() => {
        if (active) setBackendStatus("Offline");
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="app">
      <Navbar />

      <div className="layout">
        <Sidebar backendStatus={backendStatus} />

        <main className="main-content">
          <Suspense fallback={<RouteFallback />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}

function App() {

  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="auth-page" style={{ color: "var(--text-muted)" }}>
        Loading StreamVault
      </div>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="auth-page" style={{ color: "var(--text-muted)" }}>
          Loading StreamVault
        </div>
      }
    >
      <Routes>
        <Route
          path="/login"
          element={user ? <Navigate to="/" replace /> : <Login />}
        />

        <Route
          path="/signup"
          element={user ? <Navigate to="/" replace /> : <Signup />}
        />

        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Main app shell (includes Admin routes) */}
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
          <Route path="/compress" element={<VideoCompressor />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />

          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            }
          />

          <Route
            path="/admin/add-video"
            element={
              <AdminRoute>
                <AddVideo />
              </AdminRoute>
            }
          />

          <Route
            path="/admin/manage-videos"
            element={
              <AdminRoute>
                <ManageVideos />
              </AdminRoute>
            }
          />

          <Route
            path="/admin/edit-video/:videoId"
            element={
              <AdminRoute>
                <EditVideo />
              </AdminRoute>
            }
          />

          <Route
            path="/admin/compression-stats"
            element={
              <AdminRoute>
                <CompressionStats />
              </AdminRoute>
            }
          />

          <Route
            path="/admin/videos/:videoId/viewers"
            element={
              <AdminRoute>
                <VideoViewers />
              </AdminRoute>
            }
          />
        </Route>

        <Route
          path="/watch/:videoId"
          element={
            <ProtectedRoute>
              <WatchVideo />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;
