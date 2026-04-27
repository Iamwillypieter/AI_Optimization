import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "./components/ui/sonner";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Campaigns from "./pages/Campaigns";
import NewCampaign from "./pages/NewCampaign";
import CSVUpload from "./pages/CSVUpload";
import Analyses from "./pages/Analyses";
import AnalysisDetail from "./pages/AnalysisDetail";
import NewAnalysis from "./pages/NewAnalysis";
import AppShell from "./components/AppShell";
import Landing from "./pages/Landing";

const Protected = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading)
    return (
      <div
        className="min-h-screen flex items-center justify-center bg-[#050505]"
        data-testid="auth-loading"
      >
        <div className="w-40">
          <div className="pulse-line" />
        </div>
      </div>
    );
  if (!user) return <Navigate to="/login" replace />;
  return <AppShell>{children}</AppShell>;
};

const PublicOnly = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/dashboard" replace />;
  return children;
};

function App() {
  return (
    <div className="App">
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route
              path="/login"
              element={
                <PublicOnly>
                  <Login />
                </PublicOnly>
              }
            />
            <Route
              path="/register"
              element={
                <PublicOnly>
                  <Register />
                </PublicOnly>
              }
            />
            <Route
              path="/dashboard"
              element={
                <Protected>
                  <Dashboard />
                </Protected>
              }
            />
            <Route
              path="/campaigns"
              element={
                <Protected>
                  <Campaigns />
                </Protected>
              }
            />
            <Route
              path="/campaigns/new"
              element={
                <Protected>
                  <NewCampaign />
                </Protected>
              }
            />
            <Route
              path="/campaigns/upload"
              element={
                <Protected>
                  <CSVUpload />
                </Protected>
              }
            />
            <Route
              path="/analyses"
              element={
                <Protected>
                  <Analyses />
                </Protected>
              }
            />
            <Route
              path="/analyses/new"
              element={
                <Protected>
                  <NewAnalysis />
                </Protected>
              }
            />
            <Route
              path="/analyses/:id"
              element={
                <Protected>
                  <AnalysisDetail />
                </Protected>
              }
            />
          </Routes>
        </BrowserRouter>
        <Toaster
          theme="dark"
          position="top-right"
          toastOptions={{
            style: {
              background: "#0F0F11",
              border: "1px solid #1F1F22",
              color: "#fff",
            },
          }}
        />
      </AuthProvider>
    </div>
  );
}

export default App;
