
import React from "react";
import { createRoot } from "react-dom/client";

function App() {
  const [category, setCategory] = React.useState("All");

  const categories = ["All", "Trending", "New", "Popular"];

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0f172a",
      color: "white",
      fontFamily: "Arial, sans-serif",
      padding: "24px",
      boxSizing: "border-box"
    }}>
      <header style={{textAlign: "center", padding: "30px 0"}}>
        <h1 style={{color: "#38bdf8"}}>
          Desi Viral Video
        </h1>
        <p>Watch your favorite viral videos</p>
      </header>

      <section style={{
        background: "#1e293b",
        padding: "20px",
        borderRadius: "16px",
        textAlign: "center"
      }}>
        <h2>Welcome!</h2>
        <p>Discover and unlock viral videos.</p>
        <p style={{color: "#94a3b8"}}>
          Open this app inside Telegram.
        </p>
      </section>

      <h3 style={{marginTop: "30px"}}>
        Video Categories
      </h3>

      <div style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "10px"
      }}>
        {categories.map(item => (
          <button
            key={item}
            onClick={() => setCategory(item)}
            style={{
              padding: "12px 18px",
              border: "none",
              borderRadius: "20px",
              background: category === item
                ? "#0284c7"
                : "#334155",
              color: "white"
            }}
          >
            {item}
          </button>
        ))}
      </div>

      <section style={{
        marginTop: "30px",
        padding: "20px",
        background: "#1e293b",
        borderRadius: "16px",
        textAlign: "center"
      }}>
        <h3>Videos</h3>
        <p style={{color: "#94a3b8"}}>
          Video list will appear here when connected to the server.
        </p>
      </section>

      <footer style={{
        textAlign: "center",
        marginTop: "50px",
        color: "#64748b"
      }}>
        Desi Viral Video © 2026
      </footer>
    </div>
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
