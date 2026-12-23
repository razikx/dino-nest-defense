import { PortraitCanvas } from './PortraitCanvas';

export function RotateOverlay() {
  return (
    <div className="rotate-overlay" role="alert" aria-live="assertive">
      <div className="rotate-card">
        <div className="rotate-phone-anim" aria-hidden="true">
          <svg viewBox="0 0 80 80" width="76" height="76">
            <rect
              x="24"
              y="10"
              width="32"
              height="60"
              rx="7"
              fill="#FFFBEB"
              stroke="#78350F"
              strokeWidth="4"
            />
            <circle cx="40" cy="60" r="3" fill="#78350F" />
          </svg>
        </div>
        <PortraitCanvas kind="dino" id="raptor" level={1} size={74} />
        <h2>Rotate Sideways to Play!</h2>
        <p>Turn your phone into landscape for the full prehistoric battlefield.</p>
      </div>
    </div>
  );
}
