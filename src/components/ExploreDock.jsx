import { memo } from "react";

const ExploreDock = memo(function ExploreDock({ isOpen, onToggle, onReset }) {
  return (
    <div className="explore-floating-dock" role="navigation" aria-label="Explore controls">
      <button
        className="explore-reset-btn"
        onClick={onReset}
        title="Reset view"
        aria-label="Reset view to default"
        type="button"
      >
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="explore-reset-icon"
        >
          {/* Circular reload arrow matching design */}
          <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
        </svg>
      </button>

      <button
        className={`explore-pill-btn ${isOpen ? "active" : ""}`}
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label="Explore Ecosystem menu"
        type="button"
      >
        <span className="explore-pill-text">Explore Ecosystem</span>
        <span className="explore-hamburger-icon" aria-hidden="true">
          <span className="hamburger-bar" />
          <span className="hamburger-bar" />
          <span className="hamburger-bar" />
        </span>
      </button>
    </div>
  );
});

export default ExploreDock;
