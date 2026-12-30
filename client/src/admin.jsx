import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

function AdminDashboard() {
  const [password, setPassword] = useState('');
  const [loggedIn, setLoggedIn] = useState(false);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const API = 'https://desi-viral-video-api.onrender.com';

  async function login() {
    if (!password.trim()) {
      setError('পাসওয়ার্ড লিখুন');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${API}/api/admin/stats`, {
        headers: {
          'x-admin-password': password
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Login failed');
      }

      setStats(data);
      setLoggedIn(true);
    } catch (err) {
      setError(err.message || 'সার্ভারে সংযোগ হয়নি');
    } finally {
      setLoading(false);
    }
  }

  async function refreshStats() {
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${API}/api/admin/stats`, {
        headers: {
          'x-admin-password': password
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed');
      }

      setStats(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    setLoggedIn(false);
    setPassword('');
    setStats(null);
    setError('');
  }

  const goal = 50;

  return (
    <main className="admin-page">
      <header className="admin-header">
        <div>
          <div className="brand">DESI VIRAL VIDEO BD</div>
          <h1>Admin Dashboard</h1>
        </div>
        {loggedIn && (
          <button onClick={logout} className="logout">
            Logout
          </button>
        )}
      </header>

      {!loggedIn ? (
        <section className="login-card">
          <div className="lock">🔐</div>
          <h2>Admin Login</h2>
          <p>আপনার অ্যাডমিন পাসওয়ার্ড দিন</p>

          <input
            type="password"
            placeholder="Admin Password"
            value={password}
            onChange={e => setPassword(e.target.value)}
          />

          {error && <div className="error">{error}</div>}

          <button
            className="primary"
            onClick={login}
            disabled={loading}
          >
            {loading ? 'Checking...' : 'Login'}
          </button>
        </section>
      ) : (
        <>
          <section className="welcome">
            <div>
              <span>Welcome back</span>
              <h2>Administrator 👋</h2>
            </div>
            <button onClick={refreshStats} disabled={loading}>
              {loading ? 'Loading...' : '↻ Refresh'}
            </button>
          </section>

          {error && <div className="error">{error}</div>}

          <section className="stats-grid">
            <article className="stat-card">
              <span>📺</span>
              <p>Total Ad Views</p>
              <h2>{stats?.adViews ?? 0}</h2>
            </article>

            <article className="stat-card">
              <span>🔓</span>
              <p>Video Unlocks</p>
              <h2>{stats?.unlocks ?? 0}</h2>
            </article>

            <article className="stat-card">
              <span>💰</span>
              <p>Actual Earnings</p>
              <h2>Not connected</h2>
              <small>Monetag report required</small>
            </article>

            <article className="stat-card">
              <span>🎯</span>
              <p>Daily Income Goal</p>
              <h2>$50</h2>
              <small>Target per day</small>
            </article>
          </section>

          <section className="goal-card">
            <h2>🎯 Daily $50 Goal</h2>
            <p>
              প্রকৃত আয় দেখানোর জন্য Monetag রিপোর্ট সংযুক্ত করতে হবে।
            </p>
            <div className="progress">
              <div className="progress-fill" style={{ width: '0%' }} />
            </div>
            <div className="goal-label">
              <span>Actual earnings unavailable</span>
              <strong>$50 Goal</strong>
            </div>
          </section>

          <section className="info-card">
            <h3>📊 Statistics Information</h3>
            <p>Ad views এবং unlock সংখ্যা সার্ভারের কাউন্টার থেকে আসছে।</p>
            <p>এগুলো এখনো স্থায়ীভাবে সংরক্ষিত নয়। সার্ভার restart হলে reset হতে পারে।</p>
            <p>Monetag-এর প্রকৃত আয় এখানে এখনো যুক্ত করা হয়নি।</p>
          </section>
        </>
      )}

      <footer>
        DESI VIRAL VIDEO BD © 2026
      </footer>
    </main>
  );
}

createRoot(document.getElementById('root')).render(
  <AdminDashboard />
);

