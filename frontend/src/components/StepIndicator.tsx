import React from 'react';
import { Check } from 'lucide-react';

export interface Step {
  label: string;
  description?: string;
}

interface StepIndicatorProps {
  steps: Step[];
  currentStep: number; // 0-indexed
}

const StepIndicator: React.FC<StepIndicatorProps> = ({ steps, currentStep }) => {
  return (
    <div style={{ marginBottom: '40px' }}>
      {/* Step row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0' }}>
        {steps.map((step, index) => {
          const isCompleted = index < currentStep;
          const isActive = index === currentStep;
          const isPending = index > currentStep;

          return (
            <React.Fragment key={index}>
              {/* Step item */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '8px',
                  position: 'relative',
                  zIndex: 1,
                }}
              >
                {/* Circle */}
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    flexShrink: 0,
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    ...(isCompleted
                      ? {
                          background: 'var(--gradient-blue-purple)',
                          color: 'white',
                          boxShadow: 'var(--shadow-glow-blue)',
                        }
                      : isActive
                      ? {
                          background: 'var(--gradient-blue-purple)',
                          color: 'white',
                          boxShadow: '0 0 0 4px rgba(59,130,246,0.2), var(--shadow-glow-blue)',
                        }
                      : {
                          background: 'rgba(255,255,255,0.05)',
                          color: 'var(--text-muted)',
                          border: '2px solid rgba(255,255,255,0.1)',
                        }),
                  }}
                >
                  {isCompleted ? (
                    <Check size={18} />
                  ) : (
                    <span>{index + 1}</span>
                  )}
                </div>

                {/* Label */}
                <div style={{ textAlign: 'center' }}>
                  <div
                    style={{
                      fontSize: '0.8rem',
                      fontWeight: isActive || isCompleted ? 600 : 400,
                      color: isActive
                        ? 'var(--accent-blue-light)'
                        : isCompleted
                        ? 'var(--accent-emerald)'
                        : 'var(--text-muted)',
                      transition: 'color 0.3s',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {step.label}
                  </div>
                  {step.description && (
                    <div
                      style={{
                        fontSize: '0.7rem',
                        color: 'var(--text-muted)',
                        marginTop: '2px',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {step.description}
                    </div>
                  )}
                </div>
              </div>

              {/* Connector line */}
              {index < steps.length - 1 && (
                <div
                  style={{
                    flex: 1,
                    height: '2px',
                    marginBottom: '28px', // align with circles
                    background: isCompleted
                      ? 'linear-gradient(90deg, var(--accent-blue), var(--accent-purple))'
                      : 'var(--glass-border)',
                    transition: 'background 0.4s ease',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  {isCompleted && (
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background:
                          'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.4) 50%, rgba(255,255,255,0) 100%)',
                        animation: 'shimmer 2s ease infinite',
                      }}
                    />
                  )}
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Progress bar */}
      <div
        style={{
          marginTop: '16px',
          height: '3px',
          background: 'var(--glass-border)',
          borderRadius: '999px',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${((currentStep) / (steps.length - 1)) * 100}%`,
            background: 'var(--gradient-blue-purple)',
            borderRadius: '999px',
            transition: 'width 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
            boxShadow: 'var(--shadow-glow-blue)',
          }}
        />
      </div>

      {/* Step counter */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          marginTop: '8px',
        }}
      >
        <span
          style={{
            fontSize: '0.75rem',
            color: 'var(--text-muted)',
            fontWeight: 500,
          }}
        >
          Step {currentStep + 1} of {steps.length}
        </span>
      </div>
    </div>
  );
};

export default StepIndicator;
