import React from "react";
import { createRoot } from "react-dom/client";

const API_URL = "https://desi-viral-video-api.onrender.com";

function App() {
  const [videos, setVideos] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    async function loadVideos() {
      try {
        const response = await fetch(`${API_URL}/api/videos`);
        if (!response.ok) throw new Error("ভিডিও লোড করা যায়নি");

        const data = await response.json();
        setVideos(data.videos || []);
      } catch (err) {
        setError("সার্ভারের সাথে সংযোগ হচ্ছে না। আবার চেষ্টা করুন।");
      } finally {
        setLoading(false);
      }
    }

    loadVideos();
  }, []);

  function unlockVideo() {
    alert("বিজ্ঞাপন যাচাই ব্যবস্থা এখনো সংযুক্ত হয়নি। শিগগিরই চালু হবে।");
  }

  const styles = {
    page: {
      minHeight: "100vh",
      background: "#0f172a",
      color: "white",
      padding: "20px",
      fontFamily: "Arial, sans-serif",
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
    card: {
      background: "#1e293b",
      borderRadius: "15px",
      overflow: "hidden",
      marginBottom: "20px",
      border: "1px solid #334155"
    },
    thumbnail: {
      height: "180px",
      background: "linear-gradient(135deg,#164e63,#1e293b)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: "48px"
    },
    content: {
      padding: "16px"
    },
    button: {
      width: "100%",
      padding: "13px",
      background: "#0284c7",
      color: "white",
      border: "none",
      borderRadius: "9px",
      fontSize: "16px",
      fontWeight: "bold",
      marginTop: "12px"
    }
  };

  return (
    <main style={styles.page}>
      <header style={styles.header}>
        <h1 style={styles.title}>Desi Viral Video</h1>
        <p>Watch Ads • Unlock Videos • Get on Telegram</p>
      </header>

      <section style={{
        background: "#1e293b",
        padding: "18px",
        borderRadius: "15px",
        textAlign: "center",
        marginBottom: "25px"
      }}>
        <h2>Welcome!</h2>
        <p>আপনার পছন্দের ভিডিও বেছে নিন।</p>
        <p style={{color:"#94a3b8"}}>
          ৩টি বিজ্ঞাপন সম্পন্ন হলে Telegram-এ ভিডিও পাবেন।
        </p>
      </section>

      <h2>ভিডিও লাইব্রেরি</h2>

      {loading && <p>ভিডিও লোড হচ্ছে...</p>}

      {error && (
        <p style={{color:"#f87171"}}>{error}</p>
      )}

      {!loading && !error && videos.length === 0 && (
        <p style={{color:"#94a3b8"}}>
          এখনো কোনো ভিডিও পাওয়া যায়নি।
        </p>
      )}

      <section>
        {videos.map(video => (
          <article key={video.id} style={styles.card}>
            <div style={styles.thumbnail}>
              {video.thumbnailUrl ? (
                <img
                  src={video.thumbnailUrl}
                  alt={video.title}
                  style={{
                    width:"100%",
                    height:"100%",
                    objectFit:"cover"
                  }}
                />
              ) : (
                <span>▶</span>
              )}
            </div>

            <div style={styles.content}>
              <h3>{video.title}</h3>
              <p style={{color:"#94a3b8",fontSize:"13px"}}>
                Video ID: {video.id}
              </p>

              <button
                style={styles.button}
                onClick={unlockVideo}
              >
                🔓 ভিডিও আনলক করুন
              </button>
            </div>
          </article>
        ))}
      </section>

      <footer style={{
        textAlign:"center",
        color:"#64748b",
        marginTop:"40px"
      }}>
        Desi Viral Video BD © 2026
      </footer>
    </main>
  );
}

if (window.Telegram?.WebApp) {
  window.Telegram.WebApp.ready();
  window.Telegram.WebApp.expand();
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

