"use client";

import type { ReadinessSignal } from "@/types/readiness";

type Props = {
  loading: boolean;
  error?: string;
  signals: ReadinessSignal[] | null;
  totalScore: number | null;
  scoreLabel: string;
};

export default function ReadinessSection({ loading, error, signals, totalScore, scoreLabel }: Props) {
  const clamped = totalScore === null ? 0 : Math.max(0, Math.min(100, totalScore));
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const tone = clamped >= 75 ? "high" : clamped >= 50 ? "mid" : "low";

  return (
    <section className="dossier-section">
      <div className="dossier-section-head">
        <div className="dossier-section-title">
          <span className="section-step" aria-hidden="true">B</span>
          <div>
            <h4>Repository readiness</h4>
            <p className="details-muted">A quick signal based on repository activity and contribution information.</p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="details-surface loading-row">
          <span className="spinner" aria-hidden="true" />
          Checking repository…
        </div>
      ) : signals && totalScore !== null ? (
        <div className="details-surface readiness-layout">
          <div className={`readiness-gauge tone-${tone}`}>
            <svg viewBox="0 0 88 88" width="96" height="96" aria-hidden="true">
              <circle className="gauge-track" cx="44" cy="44" r={radius} />
              <circle
                className="gauge-fill"
                cx="44"
                cy="44"
                r={radius}
                strokeDasharray={circumference}
                strokeDashoffset={offset}
              />
            </svg>
            <div className="gauge-center">
              <strong>{totalScore}</strong>
              <span>/100</span>
            </div>
            <p className="gauge-label">{scoreLabel}</p>
          </div>

          <div className="readiness-signals">
            {signals.map((signal) => {
              const pct = signal.maximum > 0 ? Math.max(0, Math.min(100, Math.round((signal.score / signal.maximum) * 100))) : 0;
              return (
                <div key={signal.name} className="readiness-signal">
                  <div className="signal-top">
                    <span className="signal-name">{signal.name}</span>
                    <span className="signal-score">{signal.score} / {signal.maximum}</span>
                  </div>
                  <div className="mini-bar" aria-hidden="true">
                    <span style={{ width: `${pct}%` }} />
                  </div>
                  <ul className="signal-evidence">
                    {signal.evidence.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <p className="details-muted details-surface-empty">Readiness score unavailable. {error || ""}</p>
      )}
    </section>
  );
}
