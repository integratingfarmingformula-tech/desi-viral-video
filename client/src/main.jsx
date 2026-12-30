import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

const API_URL = "https://desi-viral-video-api.onrender.com";

function App() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadVideos();

    if (window.Telegram?.WebApp) {
      window.Telegram.WebApp.ready();
      window.Telegram.WebApp.expand();
    }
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
      setError("ভিডিও লোড হচ্ছে না। কিছুক্ষণ পর আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  }

  function unlockVideo(video) {
    alert(
      `আপনি "${video.title}" ভিডিওটি নির্বাচন করেছেন।\n\n৩টি বিজ্ঞাপন দেখার ব্যবস্থা এখনো সংযুক্ত করা হয়নি।`
    );
  }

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
      fontSize: "30px",
      margin: "0 0 10px"
    },
    subtitle: {
      color: "#cbd5e1",
      fontSize: "15px"
    },
    welcome: {
      background: "#1e293b",
      padding: "22px",
      borderRadius: "16px",
      textAlign: "center",
      marginBottom: "28px"
    },
    heading: {
      fontSize: "25px",
      marginBottom: "20px"
    },
    grid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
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
      height: "145px",
      objectFit: "cover",
      background: "#334155",
      display: "block"
    },
    content: {
      padding: "12px"
    },
    videoTitle: {
      fontSize: "15px",
      margin: "0 0 12px",
      overflowWrap: "anywhere"
    },
    button: {
      width: "100%",
      padding: "12px",
      background: "#0284c7",
      color: "white",
      border: "none",
      borderRadius: "9px",
      fontSize: "14px",
      fontWeight: "bold"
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
        <p style={styles.subtitle}>
          Watch Ads • Unlock Videos • Get on Telegram
        </p>
      </header>

      <section style={styles.welcome}>
        <h2>Welcome!</h2>
        <p>আপনার পছন্দের ভিডিও বেছে নিন।</p>
        <p style={{ color: "#94a3b8" }}>
          ৩টি বিজ্ঞাপন সম্পন্ন হলে Telegram-এ ভিডিও পাবেন।
        </p>
      </section>

      <h2 style={styles.heading}>ভিডিও লাইব্রেরি</h2>

      {loading && (
        <p style={styles.message}>ভিডিও লোড হচ্ছে...</p>
      )}

      {error && (
        <div style={styles.message}>
          <p>{error}</p>
          <button style={styles.button} onClick={loadVideos}>
            আবার চেষ্টা করুন
          </button>
        </div>
      )}

      {!loading && !error && videos.length === 0 && (
        <p style={styles.message}>
          এখনো কোনো ভিডিও পাওয়া যায়নি।
        </p>
      )}

      <section style={styles.grid}>
        {videos.map((video) => (
          <article key={video.id} style={styles.card}>
            {video.thumbnailUrl ? (
              <img
                src={video.thumbnailUrl}
                alt={video.title}
                style={styles.thumbnail}
                loading="lazy"
              />
            ) : (
              <div style={styles.thumbnail} />
            )}

            <div style={styles.content}>
              <h3 style={styles.videoTitle}>
                {video.title}
              </h3>

              <button
                style={styles.button}
                onClick={() => unlockVideo(video)}
              >
                🔒 ভিডিও আনলক করুন
              </button>
            </div>
          </article>
        ))}
      </section>

      <footer
        style={{
          textAlign: "center",
          color: "#64748b",
          marginTop: "40px",
          paddingBottom: "20px"
        }}
      >
        Desi Viral Video BD © 2026
      </footer>
    </main>
  );
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
