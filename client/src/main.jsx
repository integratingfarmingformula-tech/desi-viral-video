import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import AdminApp from "./admin";

const API_URL = "https://desi-viral-video-api.onrender.com";

function App() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyVideoId, setBusyVideoId] = useState(null);

  const params = new URLSearchParams(window.location.search);
  const targetVideoId = params.get("video");

  useEffect(() => {
    loadVideos();

    if (window.Telegram?.WebApp) {
      window.Telegram.WebApp.ready();
      window.Telegram.WebApp.expand();
    }
  }, []);

  useEffect(() => {
    if (!loading && targetVideoId) {
      const target = document.getElementById(
        `video-${targetVideoId}`
      );

      if (target) {
        setTimeout(() => {
          target.scrollIntoView({
            behavior: "smooth",
            block: "center"
          });
        }, 300);
      }
    }
  }, [loading, targetVideoId, videos]);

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

  async function unlockVideo(video) {
    const telegramUser =
      window.Telegram?.WebApp?.initDataUnsafe?.user;

    if (!telegramUser?.id) {
      alert("ভিডিও আনলক করতে Telegram Bot থেকে ওয়েবসাইট খুলুন।");
      return;
    }

    if (typeof window.show_12605236 !== "function") {
      alert("বিজ্ঞাপন লোড হয়নি। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।");
      return;
    }

    if (busyVideoId !== null) return;

    setBusyVideoId(String(video.id));

    try {
      for (let i = 1; i <= 3; i++) {
        alert(`বিজ্ঞাপন ${i}/3 শুরু হচ্ছে। বিজ্ঞাপনটি সম্পন্ন করুন।`);

        await window.show_12605236();

        const completeResponse = await fetch(
          `${API_URL}/api/ads/complete`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              userId: String(telegramUser.id),
              videoId: String(video.id),
              providerVerified: true
            })
          }
        );

        const completeData = await completeResponse.json();

        if (!completeResponse.ok) {
          throw new Error(
            completeData.error || "বিজ্ঞাপন সম্পন্ন করা যায়নি"
          );
        }

        alert(`বিজ্ঞাপন ${i}/3 সম্পন্ন হয়েছে!`);
      }

      const deliverResponse = await fetch(
        `${API_URL}/api/videos/deliver`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            userId: String(telegramUser.id),
            chatId: String(telegramUser.id),
            videoId: String(video.id)
          })
        }
      );

      const deliverData = await deliverResponse.json();

      if (!deliverResponse.ok) {
        throw new Error(
          deliverData.error || "ভিডিও পাঠানো যায়নি"
        );
      }

      alert(
        "অভিনন্দন! আপনার ভিডিও Telegram-এ পাঠানো হয়েছে। ৩০ মিনিট পর মুছে যাবে।"
      );

    } catch (err) {
      alert(
        "সমস্যা হয়েছে: " + (err.message || "আবার চেষ্টা করুন")
      );
    } finally {
      setBusyVideoId(null);
    }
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
      border: "1px solid #334155",
      transition: "border 0.3s"
    },
    selectedCard: {
      border: "2px solid #06b6d4",
      boxShadow: "0 0 18px rgba(6,182,212,0.35)"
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

      <h2 style={styles.heading}>
        {targetVideoId
          ? "আপনার নির্বাচিত ভিডিও"
          : "ভিডিও লাইব্রেরি"}
      </h2>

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
        {videos.map((video) => {
          const isTarget =
            String(video.id) === String(targetVideoId);

          return (
            <article
              key={video.id}
              id={`video-${video.id}`}
              style={{
                ...styles.card,
                ...(isTarget ? styles.selectedCard : {})
              }}
            >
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

                {isTarget && (
                  <p style={{ color: "#06b6d4", fontWeight: "bold" }}>
                    ⭐ আপনার নির্বাচিত ভিডিও
                  </p>
                )}

                <button
                  style={{
                    ...styles.button,
                    opacity:
                      busyVideoId === String(video.id) ? 0.6 : 1
                  }}
                  disabled={busyVideoId !== null}
                  onClick={() => unlockVideo(video)}
                >
                  {busyVideoId === String(video.id)
                    ? "বিজ্ঞাপন চলছে..."
                    : "🔒 ভিডিও আনলক করুন"}
                </button>
              </div>
            </article>
          );
        })}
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

const isAdmin =
  new URLSearchParams(window.location.search).get("admin") === "1";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {isAdmin ? <AdminApp /> : <App />}
  </React.StrictMode>
);

