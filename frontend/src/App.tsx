import React from 'react';
import { BrowserRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import HomePage from './pages/HomePage';
import SubmitPermitPage from './pages/SubmitPermitPage';
import CheckStatusPage from './pages/CheckStatusPage';
import StaffDashboardPage from './pages/StaffDashboardPage';

// ─── Navigation ───────────────────────────────────────────────────

function Nav() {
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <>
      <nav className="nav">
        <div className="nav-inner">
          {/* Logo */}
          <NavLink to="/" className="nav-logo" style={{ textDecoration: 'none' }}>
            <div className="nav-logo-mark">PF</div>
            <span className="nav-logo-text">
              <span>Permit</span>Flow
            </span>
          </NavLink>

          {/* Links */}
          <ul className="nav-links">
            <li>
              <NavLink
                to="/"
                end
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                Home
              </NavLink>
            </li>
            <li>
              <NavLink
                to="/submit"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                Submit Permit
              </NavLink>
            </li>
            <li>
              <NavLink
                to="/status"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                Check Status
              </NavLink>
            </li>
            <li>
              <NavLink
                to="/dashboard"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                Staff Dashboard
              </NavLink>
            </li>
          </ul>

          {/* CTA button */}
          <NavLink
            to="/submit"
            className="btn btn-primary btn-sm"
            style={{ textDecoration: 'none' }}
          >
            Apply Now
          </NavLink>
        </div>
      </nav>

      {/* Animated gradient accent bar */}
      <div className="nav-accent-bar" />
    </>
  );
}

// ─── Layout ───────────────────────────────────────────────────────

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Nav />
      <main style={{ flex: 1 }}>{children}</main>
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/submit" element={<SubmitPermitPage />} />
          <Route path="/status" element={<CheckStatusPage />} />
          <Route path="/dashboard" element={<StaffDashboardPage />} />
          <Route
            path="*"
            element={
              <div
                style={{
                  minHeight: '100vh',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '24px',
                  paddingTop: 'var(--nav-height)',
                }}
              >
                <div style={{ fontSize: '5rem', fontWeight: 900, opacity: 0.1 }}>404</div>
                <h2 style={{ fontSize: '1.5rem', color: 'var(--text-secondary)' }}>
                  Page not found
                </h2>
                <NavLink to="/" className="btn btn-primary">
                  Back to Home
                </NavLink>
              </div>
            }
          />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
