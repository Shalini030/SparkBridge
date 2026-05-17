import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { apiGet } from "../api/client";

interface UserMe {
  id: string;
  role: "CONTRIBUTOR" | "SEEKER";
}

export function CreatePodPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserMe | null>(null);
  const [newPodName, setNewPodName] = useState("");
  const [newPodDomain, setNewPodDomain] = useState("");
  const [newPodType, setNewPodType] = useState<"BASIC" | "PRO">("BASIC");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const me = await apiGet<UserMe>("/users/me");
        if (me.role !== "CONTRIBUTOR") {
          navigate("/dashboard");
        } else {
          setUser(me);
        }
      } catch (err) {
        setError((err as Error).message);
      }
    }
    load();
  }, [navigate]);

  function handleProceedToPayment() {
    if (!user || user.role !== "CONTRIBUTOR") return;
    if (!newPodName.trim() || !newPodDomain.trim()) {
      setError("Please provide both pod name and domain.");
      return;
    }

    const podData = {
      name: newPodName.trim(),
      description: `Created by ${user.role}`,
      skillDomain: newPodDomain.trim(),
      type: newPodType
    };

    const amount = newPodType === "BASIC" ? 299 : 599;

    navigate("/payment", { 
      state: { 
        type: "POD_CREATION",
        podData,
        amount,
        title: `Create ${newPodType} SkillPod`
      } 
    });
  }

  if (!user) {
    return <div className="card">Loading...</div>;
  }

  return (
    <div className="card" style={{ maxWidth: "800px", margin: "2rem auto" }}>
      <h2 style={{ textAlign: "center", marginBottom: "2rem" }}>Setup Your SkillPod</h2>
      {error && <div className="error-banner" style={{ marginBottom: "1.5rem" }}>{error}</div>}
      
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2rem" }}>
        {/* Left Column: Form */}
        <div className="form">
          <div className="form-row">
            <label>Pod Name</label>
            <input
              type="text"
              value={newPodName}
              onChange={(e) => setNewPodName(e.target.value)}
              placeholder="e.g. AI Explorers"
            />
          </div>
          <div className="form-row" style={{ marginTop: "1rem" }}>
            <label>Skill Domain</label>
            <input
              type="text"
              value={newPodDomain}
              onChange={(e) => setNewPodDomain(e.target.value)}
              placeholder="e.g. Artificial Intelligence"
            />
          </div>
          
          <div style={{ marginTop: "2.5rem" }}>
            <button className="primary-btn" style={{ width: "100%", height: "3.5rem" }} onClick={handleProceedToPayment}>
              Proceed to Payment
            </button>
            <button className="link-btn" style={{ width: "100%", marginTop: "1rem" }} onClick={() => navigate("/dashboard")}>
              Cancel
            </button>
          </div>
        </div>

        {/* Right Column: Type Selection */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <label style={{ fontWeight: 600 }}>Choose Pod Type</label>
            
            <div 
              onClick={() => setNewPodType("BASIC")}
              style={{ 
                padding: "1.25rem", 
                borderRadius: "1rem", 
                border: `2px solid ${newPodType === "BASIC" ? "#6366f1" : "rgba(255,255,255,0.05)"}`, 
                background: newPodType === "BASIC" ? "rgba(99,102,241,0.1)" : "rgba(255,255,255,0.02)",
                cursor: "pointer",
                transition: "all 0.2s"
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                <span style={{ fontWeight: 700 }}>BASIC</span>
                <span style={{ color: "#6366f1", fontWeight: 700 }}>₹299</span>
              </div>
              <p className="muted" style={{ fontSize: "0.8rem", margin: 0 }}>Standard community with chat and resource sharing.</p>
            </div>

            <div 
              onClick={() => setNewPodType("PRO")}
              style={{ 
                padding: "1.25rem", 
                borderRadius: "1rem", 
                border: `2px solid ${newPodType === "PRO" ? "#22d3ee" : "rgba(255,255,255,0.05)"}`, 
                background: newPodType === "PRO" ? "rgba(34,211,238,0.1)" : "rgba(255,255,255,0.02)",
                cursor: "pointer",
                transition: "all 0.2s"
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                <span style={{ fontWeight: 700 }}>PRO</span>
                <span style={{ color: "#22d3ee", fontWeight: 700 }}>₹599</span>
              </div>
              <p className="muted" style={{ fontSize: "0.8rem", margin: 0 }}>Enhanced community with <strong>Live Sessions (Jitsi)</strong> and advanced analytics.</p>
            </div>

            <div style={{ marginTop: "1rem", padding: "1rem", background: "rgba(34, 211, 238, 0.05)", borderRadius: "0.75rem", fontSize: "0.85rem", border: "1px solid rgba(34, 211, 238, 0.2)" }}>
               ℹ️ PRO Pods are recommended for experts who plan to host recurring live mentorship sessions.
            </div>
        </div>
      </div>
    </div>
  );
}
