import React, { useState } from "react";

const API_URL = "https://desi-viral-video-api.onrender.com";

export default function AdminApp() {
  const [password, setPassword] = useState("");
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function login(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setStats(null);

    try {
      const response = await fetch(`${API_URL}/api/admin/stats`, {
        headers: { "x-admin-password": password }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Login failed");
      }

      setStats(data);
    } catch (err) {
      setError(err.message || "সার্ভারের সাথে সংযোগ হয়নি");
    } finally {
      setLoading(false);
    }
  }

  const card = {
    background: "#1e293b",
    padding: "20px",
    borderRadius: "14px",
    border: "1px solid #334155"
  };

  return (
    <main style={{
      minHeight: "100vh",
      background: "#0f172a",
      color: "white",
      padding: "20px",
      fontFamily: "Arial, sans-serif"
    }}>
      <h1 style={{ color: "#a78bfa" }}>DESI VIRAL VIDEO BD</h1>
      <h2>Admin Dashboard</h2>

      {!stats ? (
        <form onSubmit={login} style={{ ...card, marginTop: 30 }}>
          <h3>Admin Login</h3>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Admin Password"
            required
            style={{
              width: "100%",
              padding: "14px",
              boxSizing: "border-box",
              borderRadius: 8,
              border: "1px solid #475569",
              background: "#0f172a",
              color: "white",
              marginBottom: 15
            }}
          />
          <button disabled={loading} style={{
            width: "100%",
            padding: 14,
            background: "#7c3aed",
            color: "white",
            border: 0,
            borderRadius: 8,
            fontWeight: "bold"
          }}>
            {loading ? "Checking..." : "Login"}
          </button>
          {error && <p style={{ color: "#f87171" }}>{error}</p>}
        </form>
      ) : (
        <>
          <p style={{ color: "#94a3b8" }}>Dashboard Statistics</p>

          <section style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: 12,
            marginTop: 25
          }}>
            <div style={card}>
              <p>Ad Views</p>
              <h2>{stats.adViews}</h2>
            </div>

            <div style={card}>
              <p>Video Unlocks</p>
              <h2>{stats.unlocks}</h2>
            </div>

            <div style={{ ...card, gridColumn: "1 / -1" }}>
              <p>Actual Monetag Earnings</p>
              <h2>Not Connected</h2>
              <small style={{ color: "#94a3b8" }}>
                Monetag reports/API যুক্ত হলে প্রকৃত আয় দেখা যাবে।
              </small>
            </div>

            <div style={{ ...card, gridColumn: "1 / -1" }}>
              <p>Daily Income Goal</p>
              <h2>$50</h2>
              <p style={{ color: "#fbbf24" }}>
                প্রকৃত আয়ের তথ্য এখনো পাওয়া যায়নি।
              </p>
            </div>
          </section>

          <button
            onClick={() => setStats(null)}
            style={{
              marginTop: 25,
              padding: 13,
              background: "#7c3aed",
              color: "white",
              border: 0,
              borderRadius: 8
            }}
          >
            Logout
          </button>
        </>
      )}
    </main>
  );
}

