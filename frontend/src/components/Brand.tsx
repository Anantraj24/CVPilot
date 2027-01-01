import { Link } from "react-router-dom";
export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="CVPilot home">
      <svg viewBox="0 0 40 40" aria-hidden="true" className="brand-mark">
        <rect width="40" height="40" rx="11" fill="currentColor" />
        <path
          d="M11 12h12l6 6v11H11z"
          fill="none"
          stroke="white"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M22 12v7h7M15 24h9"
          fill="none"
          stroke="white"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
      <span>CVPilot</span>
    </Link>
  );
}
