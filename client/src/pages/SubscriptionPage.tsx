import { useNavigate } from "react-router-dom";

export function SubscriptionPage() {
  const navigate = useNavigate();

  return (
    <div className="card" style={{ maxWidth: "600px" }}>
      <h2 style={{ textAlign: "center", marginBottom: "2rem" }}>Choose Your Plan</h2>
      
      <div style={{ display: "grid", gap: "1.5rem" }}>
        {/* Basic Plan */}
        <div style={{ padding: "2rem", borderRadius: "1.25rem", border: "1px solid rgba(255,255,255,0.05)", background: "rgba(255,255,255,0.01)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <h3>Basic Seeker</h3>
            <span style={{ fontSize: "1.25rem", fontWeight: 700 }}>Free</span>
          </div>
          <p className="muted" style={{ fontSize: "0.9rem", margin: "1rem 0" }}>Perfect for getting started with the Spark Bridge communities.</p>
          <ul style={{ paddingLeft: "1.2rem", color: "#94a3b8", fontSize: "0.85rem", marginBottom: "1.5rem" }}>
            <li>Join up to 2 communities</li>
            <li>Real-time chat access</li>
            <li>Basic analytics</li>
          </ul>
          <button className="secondary-btn" style={{ width: "100%" }} onClick={() => navigate("/dashboard")}>Current Plan</button>
        </div>

        {/* Pro Plan */}
        <div style={{ 
            padding: "2rem", 
            borderRadius: "1.25rem", 
            border: "1px solid #6366f1", 
            background: "linear-gradient(135deg, rgba(99,102,241,0.1), rgba(34,211,238,0.1))",
            position: "relative",
            overflow: "hidden"
        }}>
          <div style={{ position: "absolute", top: "1rem", right: "-2rem", background: "#6366f1", color: "white", padding: "0.25rem 3rem", transform: "rotate(45deg)", fontSize: "0.75rem", fontWeight: 700 }}>PREMIUM</div>
          
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <h3>Pro Seeker</h3>
            <span style={{ fontSize: "1.25rem", fontWeight: 700 }}>₹200 <small style={{ fontSize: "0.7rem", fontWeight: 400 }}>/life</small></span>
          </div>
          <p className="muted" style={{ fontSize: "0.9rem", margin: "1rem 0" }}>Unlock the full potential of learning with expanded access.</p>
          <ul style={{ paddingLeft: "1.2rem", color: "#e2e8f0", fontSize: "0.85rem", marginBottom: "1.5rem" }}>
            <li>Join up to 5 communities</li>
            <li>Priority joining requests</li>
            <li>Enhanced community visibility</li>
            <li>Support the platform contributors</li>
          </ul>
          <button className="primary-btn" style={{ width: "100%" }} onClick={() => navigate("/payment")}>Upgrade Now</button>
        </div>
      </div>

      <button
        className="link-btn"
        style={{ marginTop: "1.5rem", width: "100%" }}
        onClick={() => navigate("/dashboard")}
      >
        Return to Dashboard
      </button>
    </div>
  );
}
