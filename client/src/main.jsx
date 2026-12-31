import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import AdminApp from "./admin";

const API_URL = "https://desi-viral-video-api.onrender.com";

function App() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (window.Telegram?.WebApp) {
      window.Telegram.WebApp.ready();
      window.Telegram.WebApp.expand();
    }
    loadVideos();
  }, []);

  async function loadVideos() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/api/videos`);

      if (!response.ok) {
        throw new Error("ভিডিও লোড করা যায়নি");
      }

      const data = await response.json();
      setVideos(data.videos || []);
    } catch (err) {
      setError(err.message || "আবার চেষ্টা করুন");
    } finally {
      setLoading(false);
    }
  }

  const filteredVideos = videos.filter(video =>
    (video.title || "")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const styles = {
    page: {
      minHeight: "100vh",
      background: "#0f172a",
      color: "white",
      fontFamily: "Arial, sans-serif",
      padding: "18px",
      boxSizing: "border-box"
    },
    header: {
      textAlign: "center",
      padding: "25px 0"
    },
    title: {
      color: "#06b6d4",
      fontSize: "30px"
    },
    welcome: {
      background: "#1e293b",
      padding: "22px",
      borderRadius: "16px",
      textAlign: "center",
      marginBottom: "25px"
    },
    search: {
      width: "100%",
      padding: "15px",
      boxSizing: "border-box",
      borderRadius: "12px",
      border: "1px solid #334155",
      background: "#1e293b",
      color: "white",
      fontSize: "16px",
      marginBottom: "20px"
    },
    grid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit,minmax(145px,1fr))",
      gap: "15px"
    },
    card: {
      background: "#1e293b",
      borderRadius: "14px",
      overflow: "hidden",
      border: "1px solid #334155"
    },
    thumbnail: {
      width: "100%",
      height: "160px",
      objectFit: "cover",
      display: "block",
      background: "#334155"
    },
    content: {
      padding: "14px"
    },
    button: {
      width: "100%",
      padding: "12px",
      background: "#0284c7",
      color: "white",
      border: "none",
      borderRadius: "9px",
      fontWeight: "bold",
      marginTop: "10px"
    },
    message: {
      textAlign: "center",
      color: "#94a3b8",
      padding: "25px 10px"
    }
  };

  return (
    <main style={styles.page}>
      <header style={styles.header}>
        <h1 style={styles.title}>Desi Viral Video</h1>
        <p>Video Library</p>
      </header>

      <section style={styles.welcome}>
        <h2>Welcome!</h2>
        <p>আপনার পছন্দের ভিডিও খুঁজে নিন।</p>
      </section>

      <input
        style={styles.search}
        placeholder="🔎 ভিডিও খুঁজুন..."
        value={search}
        onChange={e => setSearch(e.target.value)}
      />

      <button style={styles.button} onClick={loadVideos}>
        🔄 Refresh Videos
      </button>

      <h2>ভিডিও লাইব্রেরি</h2>

      {loading && (
        <p style={styles.message}>ভিডিও লোড হচ্ছে...</p>
      )}

      {error && (
        <p style={styles.message}>{error}</p>
      )}

      {!loading && !error && filteredVideos.length === 0 && (
        <p style={styles.message}>কোনো ভিডিও পাওয়া যায়নি।</p>
      )}

      <section style={styles.grid}>
        {filteredVideos.map(video => (
          <article key={video.id} style={styles.card}>
            {video.thumbnailUrl && (
              <img
                src={video.thumbnailUrl}
                alt={video.title}
                style={styles.thumbnail}
                loading="lazy"
              />
            )}

            <div style={styles.content}>
              <h3>{video.title}</h3>

              {video.videoUrl && (
                <button
                  style={styles.button}
                  onClick={() =>
                    window.open(
                      video.videoUrl,
                      "_blank",
                      "noopener,noreferrer"
                    )
                  }
                >
                  ▶ ভিডিও দেখুন
                </button>
              )}
            </div>
          </article>
        ))}
      </section>

      <footer style={{
        textAlign: "center",
        color: "#64748b",
        marginTop: "40px",
        paddingBottom: "20px"
      }}>
        Desi Viral Video BD © 2026
      </footer>
    </main>
  );
}

const isAdmin =
  new URLSearchParams(window.location.search).get("admin") === "1";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {isAdmin ? <AdminApp /> : <App />}
  </React.StrictMode>
);

