import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiPost } from "../api/client";

type Role = "CONTRIBUTOR" | "SEEKER";

export function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("SEEKER");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = mode === "signup" ? "/auth/signup" : "/auth/login";
      const payload =
        mode === "signup"
          ? { name, email, password, role }
          : { email, password };
      const data = await apiPost<{ token: string }>(endpoint, payload);
      localStorage.setItem("sparkbridge_token", data.token);
      navigate("/dashboard");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card">
      <div className="auth-tabs">
        <button
          className={mode === "signup" ? "tab active" : "tab"}
          onClick={() => setMode("signup")}
        >
          Sign up
        </button>
        <button
          className={mode === "login" ? "tab active" : "tab"}
          onClick={() => setMode("login")}
        >
          Login
        </button>
      </div>

      <form className="form" onSubmit={handleSubmit}>
        {mode === "signup" && (
          <div className="form-row">
            <label>Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
        )}

        <div className="form-row">
          <label>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="form-row">
          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        {mode === "signup" && (
          <div className="form-row">
            <label>Role</label>
            <div className="pill-toggle">
              <button
                type="button"
                className={role === "SEEKER" ? "pill active" : "pill"}
                onClick={() => setRole("SEEKER")}
              >
                Seeker
              </button>
              <button
                type="button"
                className={role === "CONTRIBUTOR" ? "pill active" : "pill"}
                onClick={() => setRole("CONTRIBUTOR")}
              >
                Contributor
              </button>
            </div>
          </div>
        )}

        {error && <div className="error-banner">{error}</div>}

        <button className="primary-btn" type="submit" disabled={loading}>
          {loading ? "Please wait..." : mode === "signup" ? "Create account" : "Log in"}
        </button>
      </form>
    </div>
  );
}

