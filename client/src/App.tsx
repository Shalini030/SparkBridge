import { Routes, Route, Navigate, Link, useNavigate } from "react-router-dom";
import { AuthPage } from "./pages/AuthPage";
import { DashboardPage } from "./pages/DashboardPage";
import { EngagementPlaceholderPage } from "./pages/EngagementPlaceholderPage";
import { SubscriptionPage } from "./pages/SubscriptionPage";
import { CreatePodPage } from "./pages/CreatePodPage";
import { PodWorkspacePage } from "./pages/PodWorkspacePage";
import { PodSessionsPage } from "./pages/PodSessionsPage";
import { LiveSessionPage } from "./pages/LiveSessionPage";
import { PaymentPage } from "./pages/PaymentPage";

function Header() {
  const navigate = useNavigate();
  const token = typeof window !== "undefined" ? localStorage.getItem("sparkbridge_token") : null;
  
  let role = null;
  if (token) {
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      role = payload.role;
    } catch (e) {}
  }

  function handleLogout() {
    localStorage.removeItem("sparkbridge_token");
    navigate("/auth");
  }

  return (
    <header className="app-header">
      <div className="logo">Spark Bridge</div>
      <nav className="nav-links">
        <Link to="/auth">Auth</Link>
        <Link to="/dashboard">Dashboard</Link>
        {role === "CONTRIBUTOR" && <Link to="/create-pod">Create Pod</Link>}
        {token && (
          <button className="link-btn" onClick={handleLogout}>
            Logout
          </button>
        )}
      </nav>
    </header>
  );
}

function App() {
  return (
    <div className="app-shell">
      <Header />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Navigate to="/auth" replace />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/create-pod" element={<CreatePodPage />} />
          <Route path="/subscription" element={<SubscriptionPage />} />
          <Route path="/payment" element={<PaymentPage />} />
          <Route path="/engagement" element={<EngagementPlaceholderPage />} />
          <Route path="/pod/:podId/workspace" element={<PodWorkspacePage />} />
          <Route path="/pod/:podId/sessions" element={<PodSessionsPage />} />
          <Route path="/pod/:podId/live/:sessionId" element={<LiveSessionPage />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;

