import React from 'react';

interface LoadingSpinnerProps {
  message?: string;
  size?: 'sm' | 'md' | 'lg';
  overlay?: boolean;
  inline?: boolean;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  message,
  size = 'md',
  overlay = false,
  inline = false,
}) => {
  const spinnerSize =
    size === 'sm' ? 24 : size === 'lg' ? 56 : 40;

  const borderWidth =
    size === 'sm' ? 2 : size === 'lg' ? 4 : 3;

  const spinner = (
    <div
      style={{
        width: spinnerSize,
        height: spinnerSize,
        borderRadius: '50%',
        border: `${borderWidth}px solid rgba(59, 130, 246, 0.15)`,
        borderTopColor: 'var(--accent-blue)',
        borderRightColor: 'var(--accent-purple)',
        animation: 'spin 0.8s linear infinite',
        flexShrink: 0,
      }}
    />
  );

  if (inline) {
    return spinner;
  }

  if (overlay) {
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(10, 15, 30, 0.8)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '20px',
          zIndex: 1000,
        }}
      >
        {spinner}
        {message && (
          <p
            style={{
              color: 'var(--text-secondary)',
              fontSize: '0.9375rem',
              fontWeight: 500,
            }}
          >
            {message}
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '16px',
        padding: size === 'lg' ? '64px 32px' : '40px 24px',
      }}
    >
      {/* Glassmorphism card wrapper */}
      <div
        className="glass-card"
        style={{
          padding: size === 'lg' ? '48px 56px' : '32px 40px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '20px',
          animation: 'fade-in 0.3s ease',
        }}
      >
        {/* Animated rings */}
        <div style={{ position: 'relative', width: spinnerSize + 32, height: spinnerSize + 32 }}>
          {/* Outer ring */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '50%',
              border: '1px solid rgba(59, 130, 246, 0.1)',
              animation: 'spin 3s linear infinite reverse',
            }}
          />
          {/* Middle ring */}
          <div
            style={{
              position: 'absolute',
              inset: '6px',
              borderRadius: '50%',
              border: '1px solid rgba(124, 58, 237, 0.15)',
              animation: 'spin 2s linear infinite',
            }}
          />
          {/* Spinner */}
          <div
            style={{
              position: 'absolute',
              inset: '16px',
              borderRadius: '50%',
              border: `${borderWidth}px solid rgba(59, 130, 246, 0.15)`,
              borderTopColor: 'var(--accent-blue)',
              borderRightColor: 'var(--accent-purple)',
              animation: 'spin 0.8s linear infinite',
            }}
          />
          {/* Center dot */}
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              background: 'var(--accent-blue)',
              boxShadow: 'var(--shadow-glow-blue)',
              animation: 'pulse-glow 1.2s ease-in-out infinite',
            }}
          />
        </div>

        {message && (
          <div style={{ textAlign: 'center' }}>
            <p
              style={{
                color: 'var(--text-secondary)',
                fontSize: '0.9375rem',
                fontWeight: 500,
              }}
            >
              {message}
            </p>
            <div
              style={{
                display: 'flex',
                gap: '4px',
                justifyContent: 'center',
                marginTop: '8px',
              }}
            >
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  style={{
                    width: '4px',
                    height: '4px',
                    borderRadius: '50%',
                    background: 'var(--accent-blue)',
                    animation: `pulse-glow 1.2s ease-in-out ${i * 0.2}s infinite`,
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LoadingSpinner;
