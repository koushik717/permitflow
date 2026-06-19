import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Zap,
  Eye,
  GitBranch,
  BarChart3,
  ArrowRight,
  Shield,
  Clock,
  CheckCircle,
  Sparkles,
  Building2,
  FileText,
  TrendingUp,
  RefreshCw,
} from 'lucide-react';
import { getReportSummary } from '../api/reports';
import type { ReportSummary } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';

// ─── Animated Counter ─────────────────────────────────────────────
function AnimatedNumber({ value, suffix = '' }: { value: number; suffix?: string }) {
  const [displayed, setDisplayed] = useState(0);

  useEffect(() => {
    const duration = 1500;
    const steps = 60;
    const stepDuration = duration / steps;
    let current = 0;

    const timer = setInterval(() => {
      current++;
      setDisplayed(Math.round((value * current) / steps));
      if (current >= steps) {
        clearInterval(timer);
        setDisplayed(value);
      }
    }, stepDuration);

    return () => clearInterval(timer);
  }, [value]);

  return (
    <span>
      {displayed.toLocaleString()}
      {suffix}
    </span>
  );
}

// ─── Feature Card ─────────────────────────────────────────────────
interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  gradient: string;
  delay: number;
}

function FeatureCard({ icon, title, description, gradient, delay }: FeatureCardProps) {
  return (
    <div
      className="glass-card"
      style={{
        padding: '32px',
        opacity: 0,
        animation: `fade-in-up 0.6s cubic-bezier(0.4, 0, 0.2, 1) ${delay}ms forwards`,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Background gradient blob */}
      <div
        style={{
          position: 'absolute',
          top: '-20px',
          right: '-20px',
          width: '100px',
          height: '100px',
          borderRadius: '50%',
          background: gradient,
          opacity: 0.06,
          filter: 'blur(20px)',
        }}
      />

      {/* Icon */}
      <div
        style={{
          width: '52px',
          height: '52px',
          borderRadius: '14px',
          background: gradient,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '20px',
          boxShadow: `0 4px 16px ${gradient.includes('3b82f6') ? 'rgba(59,130,246,0.3)' : gradient.includes('7c3aed') ? 'rgba(124,58,237,0.3)' : gradient.includes('10b981') ? 'rgba(16,185,129,0.3)' : 'rgba(245,158,11,0.3)'}`,
        }}
      >
        {icon}
      </div>

      <h3
        style={{
          fontSize: '1.125rem',
          fontWeight: 700,
          marginBottom: '10px',
          color: 'var(--text-primary)',
        }}
      >
        {title}
      </h3>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.9375rem', lineHeight: 1.7 }}>
        {description}
      </p>
    </div>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────
interface StatCardProps {
  label: string;
  value: number;
  suffix?: string;
  prefix?: string;
  icon: React.ReactNode;
  color: string;
  delay: number;
}

function StatCard({ label, value, suffix, prefix, icon, color, delay }: StatCardProps) {
  return (
    <div
      className="glass-card metric-card"
      style={{
        opacity: 0,
        animation: `fade-in-up 0.5s ease ${delay}ms forwards`,
        borderTop: `2px solid ${color}40`,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <div
            className="metric-value"
            style={{ color }}
          >
            {prefix}
            <AnimatedNumber value={value} suffix={suffix} />
          </div>
          <div className="metric-label">{label}</div>
        </div>
        <div
          style={{
            padding: '10px',
            borderRadius: '12px',
            background: `${color}15`,
            color: color,
          }}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

// ─── HomePage ─────────────────────────────────────────────────────
export default function HomePage() {
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState(false);

  useEffect(() => {
    getReportSummary()
      .then(setSummary)
      .catch(() => setSummaryError(true))
      .finally(() => setSummaryLoading(false));
  }, []);

  return (
    <div className="page" style={{ background: 'var(--bg-primary)', overflowX: 'hidden' }}>
      {/* ── Floating Background Shapes ── */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          overflow: 'hidden',
          zIndex: 0,
        }}
      >
        {/* Large blue orb */}
        <div
          style={{
            position: 'absolute',
            top: '-15%',
            left: '-10%',
            width: '600px',
            height: '600px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 70%)',
            animation: 'float 8s ease-in-out infinite',
          }}
        />
        {/* Purple orb */}
        <div
          style={{
            position: 'absolute',
            top: '20%',
            right: '-15%',
            width: '500px',
            height: '500px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(124,58,237,0.1) 0%, transparent 70%)',
            animation: 'float-delayed 10s ease-in-out infinite',
          }}
        />
        {/* Emerald orb */}
        <div
          style={{
            position: 'absolute',
            bottom: '10%',
            left: '30%',
            width: '400px',
            height: '400px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(16,185,129,0.07) 0%, transparent 70%)',
            animation: 'float 12s ease-in-out infinite 3s',
          }}
        />
        {/* Grid pattern overlay */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `
              linear-gradient(rgba(59,130,246,0.03) 1px, transparent 1px),
              linear-gradient(90deg, rgba(59,130,246,0.03) 1px, transparent 1px)
            `,
            backgroundSize: '60px 60px',
          }}
        />
      </div>

      {/* ── Hero Section ── */}
      <section
        style={{
          position: 'relative',
          zIndex: 1,
          minHeight: '92vh',
          display: 'flex',
          alignItems: 'center',
          padding: '80px 0 40px',
        }}
      >
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: '900px', margin: '0 auto' }}>
            {/* Eyebrow badge */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '6px 16px',
                background: 'rgba(59,130,246,0.1)',
                border: '1px solid rgba(59,130,246,0.25)',
                borderRadius: '999px',
                marginBottom: '32px',
                animation: 'fade-in-up 0.5s ease forwards',
              }}
            >
              <Sparkles size={14} color="var(--accent-blue)" />
              <span
                style={{
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  color: 'var(--accent-blue-light)',
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                }}
              >
                AI-Powered Government Automation
              </span>
            </div>

            {/* Main headline */}
            <h1
              style={{
                fontSize: 'clamp(2.5rem, 6vw, 4.5rem)',
                fontWeight: 900,
                lineHeight: 1.1,
                letterSpacing: '-0.04em',
                marginBottom: '24px',
                opacity: 0,
                animation: 'fade-in-up 0.6s ease 100ms forwards',
              }}
            >
              Streamline Your{' '}
              <span
                style={{
                  background: 'linear-gradient(135deg, #3b82f6 0%, #7c3aed 50%, #06b6d4 100%)',
                  backgroundSize: '200% 200%',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  animation: 'gradient-shift 4s ease infinite',
                }}
              >
                Permit Process
              </span>
            </h1>

            {/* Subtitle */}
            <p
              style={{
                fontSize: 'clamp(1rem, 2vw, 1.25rem)',
                color: 'var(--text-secondary)',
                lineHeight: 1.7,
                maxWidth: '680px',
                margin: '0 auto 48px',
                opacity: 0,
                animation: 'fade-in-up 0.6s ease 200ms forwards',
              }}
            >
              PermitFlow combines AI-powered document intake, real-time workflow automation,
              and Power Platform analytics to cut permit processing time by up to{' '}
              <strong style={{ color: 'var(--accent-emerald)' }}>70%</strong>.
            </p>

            {/* CTA Buttons */}
            <div
              style={{
                display: 'flex',
                gap: '16px',
                justifyContent: 'center',
                flexWrap: 'wrap',
                opacity: 0,
                animation: 'fade-in-up 0.6s ease 300ms forwards',
              }}
            >
              <Link
                to="/submit"
                className="btn btn-primary btn-lg"
                style={{ textDecoration: 'none' }}
              >
                <FileText size={20} />
                Submit a Permit
                <ArrowRight size={18} />
              </Link>
              <Link
                to="/status"
                className="btn btn-secondary btn-lg"
                style={{ textDecoration: 'none' }}
              >
                <Eye size={20} />
                Check Status
              </Link>
            </div>

            {/* Trust indicators */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '32px',
                marginTop: '56px',
                opacity: 0,
                animation: 'fade-in-up 0.6s ease 450ms forwards',
                flexWrap: 'wrap',
              }}
            >
              {[
                { icon: <Shield size={15} />, text: 'SOC 2 Compliant' },
                { icon: <Clock size={15} />, text: '24/7 Processing' },
                { icon: <CheckCircle size={15} />, text: 'WCAG Accessible' },
              ].map(({ icon, text }) => (
                <div
                  key={text}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '0.875rem',
                    color: 'var(--text-muted)',
                  }}
                >
                  <span style={{ color: 'var(--accent-emerald)' }}>{icon}</span>
                  {text}
                </div>
              ))}
            </div>
          </div>

          {/* Hero Visual — floating card mockup */}
          <div
            style={{
              marginTop: '72px',
              display: 'flex',
              justifyContent: 'center',
              opacity: 0,
              animation: 'fade-in-up 0.7s ease 550ms forwards',
            }}
          >
            <div
              className="glass-card"
              style={{
                padding: '24px 32px',
                maxWidth: '700px',
                width: '100%',
                background: 'rgba(255,255,255,0.04)',
                display: 'flex',
                gap: '32px',
                alignItems: 'center',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#f43f5e' }} />
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#fbbf24' }} />
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981' }} />
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginLeft: '8px' }}>
                  permitflow.gov / submit
                </span>
              </div>
              <div style={{ flex: 1, minWidth: '200px' }}>
                <div
                  style={{
                    display: 'flex',
                    gap: '8px',
                    alignItems: 'center',
                    padding: '10px 16px',
                    background: 'rgba(16,185,129,0.1)',
                    borderRadius: '8px',
                    border: '1px solid rgba(16,185,129,0.2)',
                  }}
                >
                  <CheckCircle size={16} color="var(--accent-emerald)" />
                  <span style={{ fontSize: '0.875rem', color: 'var(--accent-emerald-light)', fontWeight: 600 }}>
                    Building Permit #BP-2024-0847 — Approved in 3.2 days
                  </span>
                </div>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.75rem',
                  color: 'var(--accent-purple-light)',
                  background: 'rgba(124,58,237,0.1)',
                  border: '1px solid rgba(124,58,237,0.2)',
                  padding: '4px 10px',
                  borderRadius: '999px',
                }}
              >
                <Sparkles size={12} />
                AI-classified
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats Section ── */}
      <section style={{ position: 'relative', zIndex: 1, padding: '64px 0', background: 'rgba(0,0,0,0.2)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '40px' }}>
            <span className="section-eyebrow">Live Platform Metrics</span>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '4px', alignItems: 'center' }}>
              <div
                style={{
                  width: '8px', height: '8px', borderRadius: '50%',
                  background: 'var(--accent-emerald)',
                  boxShadow: '0 0 8px rgba(16,185,129,0.8)',
                  animation: 'pulse-glow 2s ease-in-out infinite',
                }}
              />
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Real-time data</span>
            </div>
          </div>

          {summaryLoading ? (
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <LoadingSpinner message="Loading metrics..." />
            </div>
          ) : summaryError || !summary ? (
            <div className="grid-4">
              {[
                { label: 'Total Permits', value: 1284, color: 'var(--accent-blue)', icon: <FileText size={20} />, suffix: '' },
                { label: 'Approved', value: 947, color: 'var(--accent-emerald)', icon: <CheckCircle size={20} />, suffix: '' },
                { label: 'Avg Processing (days)', value: 4, color: 'var(--accent-purple)', icon: <Clock size={20} />, suffix: 'd' },
                { label: 'Automation Rate', value: 78, color: 'var(--accent-amber)', icon: <Zap size={20} />, suffix: '%' },
              ].map(({ label, value, color, icon, suffix }, i) => (
                <StatCard key={label} label={label} value={value} suffix={suffix} icon={icon} color={color} delay={i * 100} />
              ))}
            </div>
          ) : (
            <div className="grid-4">
              <StatCard label="Total Permits" value={summary.totalPermits} icon={<FileText size={20} />} color="var(--accent-blue)" delay={0} />
              <StatCard label="Total Approved" value={summary.approvedCount} icon={<CheckCircle size={20} />} color="var(--accent-emerald)" delay={100} />
              <StatCard label="Avg Processing Days" value={Math.round(summary.avgProcessingDays)} suffix="d" icon={<Clock size={20} />} color="var(--accent-purple)" delay={200} />
              <StatCard label="Automation Rate" value={Math.round(summary.automationRate)} suffix="%" icon={<Zap size={20} />} color="var(--accent-amber)" delay={300} />
            </div>
          )}

          {!summaryLoading && !summaryError && summary && (
            <div style={{ textAlign: 'center', marginTop: '20px' }}>
              <button
                onClick={() => {
                  setSummaryLoading(true);
                  getReportSummary()
                    .then(setSummary)
                    .catch(() => setSummaryError(true))
                    .finally(() => setSummaryLoading(false));
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  fontSize: '0.8rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  transition: 'color 0.2s',
                }}
              >
                <RefreshCw size={12} />
                Refresh
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ── Features Section ── */}
      <section className="section" style={{ position: 'relative', zIndex: 1 }}>
        <div className="container">
          <div className="section-header">
            <span className="section-eyebrow">Platform Capabilities</span>
            <h2 className="section-title">
              Built for{' '}
              <span className="gradient-text">Modern Government</span>
            </h2>
            <p className="section-subtitle">
              Every feature designed to reduce friction, increase transparency, and
              deliver faster outcomes for residents and staff alike.
            </p>
          </div>

          <div className="grid-4">
            <FeatureCard
              icon={<Sparkles size={24} color="white" />}
              title="AI-Powered Intake"
              description="Our AI agent automatically classifies permit types, identifies required documents, and pre-fills fields — reducing intake errors by 85%."
              gradient="linear-gradient(135deg, #3b82f6, #7c3aed)"
              delay={0}
            />
            <FeatureCard
              icon={<Eye size={24} color="white" />}
              title="Real-Time Tracking"
              description="Applicants get live status updates at every stage. No more calling the office — full transparency from submission to approval."
              gradient="linear-gradient(135deg, #10b981, #06b6d4)"
              delay={100}
            />
            <FeatureCard
              icon={<GitBranch size={24} color="white" />}
              title="Power Automate Workflows"
              description="Automated review routing, escalation rules, and approval chains via Microsoft Power Automate — zero manual handoffs."
              gradient="linear-gradient(135deg, #7c3aed, #f43f5e)"
              delay={200}
            />
            <FeatureCard
              icon={<BarChart3 size={24} color="white" />}
              title="Power BI Analytics"
              description="Embedded dashboards give leadership real-time visibility into processing times, bottlenecks, staff workload, and approval rates."
              gradient="linear-gradient(135deg, #f59e0b, #f43f5e)"
              delay={300}
            />
          </div>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section
        style={{
          position: 'relative',
          zIndex: 1,
          padding: '80px 0',
          background: 'rgba(0,0,0,0.15)',
        }}
      >
        <div className="container">
          <div className="section-header">
            <span className="section-eyebrow">How It Works</span>
            <h2 className="section-title">
              From Submission to{' '}
              <span className="gradient-text-emerald">Approval</span>
            </h2>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '0',
              position: 'relative',
            }}
          >
            {[
              {
                step: '01',
                icon: <FileText size={28} />,
                title: 'Submit Online',
                desc: 'Fill out the guided form with project details.',
                color: '#3b82f6',
              },
              {
                step: '02',
                icon: <Sparkles size={28} />,
                title: 'AI Classification',
                desc: 'The AI agent validates, classifies, and routes instantly.',
                color: '#7c3aed',
              },
              {
                step: '03',
                icon: <GitBranch size={28} />,
                title: 'Auto Routing',
                desc: 'Power Automate sends it to the right department.',
                color: '#06b6d4',
              },
              {
                step: '04',
                icon: <Eye size={28} />,
                title: 'Staff Review',
                desc: 'Reviewers get a clean dashboard with all documents.',
                color: '#10b981',
              },
              {
                step: '05',
                icon: <CheckCircle size={28} />,
                title: 'Decision & Notify',
                desc: 'Applicant is notified instantly on approval or request for info.',
                color: '#f59e0b',
              },
            ].map(({ step, icon, title, desc, color }, i) => (
              <div
                key={step}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  padding: '32px 24px',
                  position: 'relative',
                  opacity: 0,
                  animation: `fade-in-up 0.5s ease ${i * 100}ms forwards`,
                }}
              >
                {/* Connector */}
                {i < 4 && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '52px',
                      right: '-10%',
                      width: '20%',
                      height: '2px',
                      background: `linear-gradient(90deg, ${color}, transparent)`,
                      zIndex: 0,
                    }}
                  />
                )}

                <div
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    letterSpacing: '0.1em',
                    color: color,
                    marginBottom: '12px',
                    opacity: 0.6,
                  }}
                >
                  STEP {step}
                </div>
                <div
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '18px',
                    background: `${color}15`,
                    border: `1px solid ${color}30`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color,
                    marginBottom: '16px',
                    position: 'relative',
                    zIndex: 1,
                  }}
                >
                  {icon}
                </div>
                <h4 style={{ fontWeight: 700, marginBottom: '8px' }}>{title}</h4>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  {desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section style={{ position: 'relative', zIndex: 1, padding: '80px 0' }}>
        <div className="container">
          <div
            className="glass-card"
            style={{
              padding: '64px',
              textAlign: 'center',
              background: 'linear-gradient(135deg, rgba(59,130,246,0.08) 0%, rgba(124,58,237,0.08) 100%)',
              border: '1px solid rgba(59,130,246,0.15)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            {/* Background decoration */}
            <div
              style={{
                position: 'absolute',
                top: '-50%',
                left: '-10%',
                width: '300px',
                height: '300px',
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(59,130,246,0.1) 0%, transparent 70%)',
                pointerEvents: 'none',
              }}
            />
            <div
              style={{
                position: 'absolute',
                bottom: '-50%',
                right: '-10%',
                width: '300px',
                height: '300px',
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(124,58,237,0.1) 0%, transparent 70%)',
                pointerEvents: 'none',
              }}
            />

            <TrendingUp
              size={48}
              style={{
                color: 'var(--accent-blue)',
                margin: '0 auto 24px',
                display: 'block',
                opacity: 0.8,
              }}
            />
            <h2
              style={{
                fontSize: 'clamp(1.75rem, 4vw, 2.75rem)',
                fontWeight: 900,
                marginBottom: '16px',
                position: 'relative',
              }}
            >
              Ready to Transform Your{' '}
              <span className="gradient-text">Permit Operations?</span>
            </h2>
            <p
              style={{
                color: 'var(--text-secondary)',
                fontSize: '1.125rem',
                maxWidth: '560px',
                margin: '0 auto 40px',
                position: 'relative',
              }}
            >
              Start processing permits faster today. Submit your first application
              in under 5 minutes.
            </p>
            <div
              style={{
                display: 'flex',
                gap: '16px',
                justifyContent: 'center',
                flexWrap: 'wrap',
                position: 'relative',
              }}
            >
              <Link to="/submit" className="btn btn-primary btn-lg" style={{ textDecoration: 'none' }}>
                <FileText size={20} />
                Submit a Permit
              </Link>
              <Link to="/dashboard" className="btn btn-secondary btn-lg" style={{ textDecoration: 'none' }}>
                <BarChart3 size={20} />
                Staff Dashboard
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer
        style={{
          position: 'relative',
          zIndex: 1,
          borderTop: '1px solid var(--glass-border)',
          padding: '40px 0',
          background: 'rgba(0,0,0,0.3)',
        }}
      >
        <div className="container">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '24px',
            }}
          >
            {/* Logo */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div className="nav-logo-mark" style={{ width: '32px', height: '32px', fontSize: '12px' }}>
                PF
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>PermitFlow</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  © 2024 PermitFlow. All rights reserved.
                </div>
              </div>
            </div>

            {/* Tech stack badges */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {[
                { label: 'React 18', color: '#61dafb' },
                { label: 'Power Automate', color: '#0078d4' },
                { label: 'Power BI', color: '#f2c811' },
                { label: 'Azure AI', color: '#7c3aed' },
                { label: 'ASP.NET Core', color: '#512bd4' },
              ].map(({ label, color }) => (
                <span
                  key={label}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '999px',
                    fontSize: '0.7rem',
                    fontWeight: 600,
                    background: `${color}15`,
                    border: `1px solid ${color}30`,
                    color: color,
                  }}
                >
                  {label}
                </span>
              ))}
            </div>

            {/* Links */}
            <div style={{ display: 'flex', gap: '20px' }}>
              {['Privacy', 'Terms', 'Accessibility', 'Contact'].map((link) => (
                <a
                  key={link}
                  href="#"
                  style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}
                >
                  {link}
                </a>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
