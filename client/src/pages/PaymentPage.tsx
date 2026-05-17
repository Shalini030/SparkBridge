import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { apiPost } from "../api/client";

export function PaymentPage() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();

  // Extract payment details from location state
  const { type, podData, amount, title } = (location.state as any) || {
    type: "SEEKER_UPGRADE",
    amount: 200,
    title: "PRO Membership"
  };

  const [cardHolder, setCardHolder] = useState("");
  const [cardNumber, setCardNumber] = useState("");

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Simulate network delay
    setTimeout(async () => {
      try {
        if (type === "POD_CREATION") {
          await apiPost("/skillpods", {
            ...podData,
            isPaid: true // Mark as paid for development simplicity
          });
        } else {
          await apiPost("/subscriptions/upgrade");
        }
        
        setSuccess(true);
        // Redirect after showing success animation for 2 seconds
        setTimeout(() => {
          navigate("/dashboard", { 
            state: { successMessage: type === "POD_CREATION" ? "SkillPod created and activated!" : "Subscription upgraded! You are now PRO." } 
          });
        }, 2500);
      } catch (err) {
        setError((err as Error).message);
        setLoading(false);
      }
    }, 2000);
  };

  if (success) {
    return (
      <div className="payment-card payment-success">
        <div className="checkmark-container">
          <svg className="checkmark-circle" viewBox="0 0 52 52">
            <circle className="checkmark-circle" cx="26" cy="26" r="25" fill="none" />
            <path className="checkmark-check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8" />
          </svg>
        </div>
        <h2>Payment Successful!</h2>
        <p className="muted">Processing your {type === "POD_CREATION" ? "Pod activation" : "upgrade"}...</p>
      </div>
    );
  }

  return (
    <div className="payment-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
        <h2 style={{ margin: 0 }}>Checkout</h2>
        <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Visa_Inc._logo.svg/2560px-Visa_Inc._logo.svg.png" alt="Visa" style={{ height: "20px" }} />
      </div>

      {error && <div className="error-banner" style={{ marginBottom: "1.5rem" }}>{error}</div>}

      <div style={{ background: "rgba(255,255,255,0.03)", padding: "1.25rem", borderRadius: "1rem", marginBottom: "2rem", border: "1px solid rgba(255,255,255,0.05)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
          <span className="muted">Order</span>
          <span style={{ fontWeight: 600 }}>{title}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span className="muted">Total Amount</span>
          <span style={{ fontWeight: 700, color: "#6366f1", fontSize: "1.2rem" }}>₹{amount}.00</span>
        </div>
      </div>

      <form onSubmit={handlePayment} className="form">
        <div className="card-input-group">
          <label>Cardholder Name</label>
          <input 
            className="card-input" 
            type="text" 
            placeholder="John Doe" 
            required 
            value={cardHolder}
            onChange={(e) => setCardHolder(e.target.value)}
          />
        </div>

        <div className="card-input-group">
          <label>Card Number</label>
          <input 
            className="card-input" 
            type="text" 
            placeholder="xxxx xxxx xxxx xxxx" 
            maxLength={19}
            required 
            value={cardNumber}
            onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '').match(/.{1,4}/g)?.join(' ') || '';
                setCardNumber(val);
            }}
          />
        </div>

        <div style={{ display: "flex", gap: "1rem" }}>
          <div className="card-input-group" style={{ flex: 1 }}>
            <label>Expiry Date</label>
            <input className="card-input" type="text" placeholder="MM/YY" maxLength={5} required />
          </div>
          <div className="card-input-group" style={{ flex: 1 }}>
            <label>CVV</label>
            <input className="card-input" type="password" placeholder="***" maxLength={3} required />
          </div>
        </div>

        <button 
          className="primary-btn" 
          type="submit" 
          disabled={loading} 
          style={{ width: "100%", marginTop: "1rem", height: "3.5rem" }}
        >
          {loading ? "Processing Securely..." : `Pay ₹${amount}.00 Now`}
        </button>

        <button 
          type="button"
          className="link-btn" 
          style={{ width: "100%", marginTop: "1rem", fontSize: "0.85rem" }}
          onClick={() => navigate(-1)}
        >
          Cancel and return
        </button>
      </form>

      <p className="muted" style={{ textAlign: "center", fontSize: "0.75rem", marginTop: "2rem" }}>
         🔒 Secured by DummyPay Gateway. Data is not stored.
      </p>
    </div>
  );
}
