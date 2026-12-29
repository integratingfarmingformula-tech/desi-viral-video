import React from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

function App() {
  const [category, setCategory] = React.useState("All");

  const categories = ["All", "Trending", "New", "Popular"];

  return (
    <main style={{
      minHeight: "100vh",
      background: "#0b1120",
      color: "#fff",
      fontFamily: "Arial, sans-serif",
      padding: "20px",
      maxWidth: "700px",
      margin: "auto"
    }}>
      <header style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center"
      }}>
        <div>
          <h2 style={{color:"#38bdf8", marginBottom:5}}>
            DESI VIRAL
          </h2>
          <small style={{color:"#94a3b8"}}>
            Video unlock platform
          </small>
        </div>
        <div style={{
          background:"#1e293b",
          padding:"10px 14px",
          borderRadius:20
        }}>
          <span>▶ Video</span>
        </div>
      </header>

      <section style={{
        marginTop:25,
        padding:25,
        borderRadius:18,
        background:"linear-gradient(135deg,#075985,#172554)"
      }}>
        <h1>Welcome!</h1>
        <p style={{color:"#dbeafe"}}>
          Discover and unlock your favorite viral videos.
        </p>
        <p style={{fontSize:13,color:"#bfdbfe"}}>
          Select a video to get started.
        </p>
      </section>

      <h3 style={{marginTop:30}}>Categories</h3>

      <div style={{
        display:"flex",
        gap:9,
        overflowX:"auto",
        paddingBottom:10
      }}>
        {categories.map(item => (
          <button
            key={item}
            onClick={() => setCategory(item)}
            style={{
              border:0,
              borderRadius:20,
              padding:"11px 18px",
              whiteSpace:"nowrap",
              color:"#fff",
              background:category === item
                ? "#0284c7"
                : "#1e293b"
            }}
          >
            {item}
          </button>
        ))}
      </div>

      <section style={{
        marginTop:20,
        background:"#172033",
        borderRadius:16,
        padding:22,
        textAlign:"center"
      }}>
        <div style={{fontSize:42}}>🎬</div>
        <h3>Videos Coming Soon</h3>
        <p style={{
          color:"#94a3b8",
          fontSize:14,
          lineHeight:1.6
        }}>
          Videos from our private Telegram channel
          will appear here after the video library
          is connected.
        </p>
      </section>

      <section style={{
        marginTop:20,
        background:"#172033",
        padding:18,
        borderRadius:16
      }}>
        <h3>How to Unlock</h3>
        <p>① Choose a video</p>
        <p>② Complete 3 advertisements</p>
        <p>③ Receive your video in Telegram</p>
        <p>④ Video deletes after 30 minutes</p>
      </section>

      <footer style={{
        textAlign:"center",
        color:"#64748b",
        marginTop:35,
        fontSize:12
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

