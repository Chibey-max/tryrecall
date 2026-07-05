export function GraphIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden="true">
      <line x1="3" y1="3" x2="6" y2="9" stroke="#7fe3b4" strokeWidth="0.8" />
      <line x1="9" y1="3" x2="6" y2="9" stroke="#7fe3b4" strokeWidth="0.8" />
      <circle cx="3" cy="3" r="1.6" fill="#7fe3b4" />
      <circle cx="9" cy="3" r="1.6" fill="#7fe3b4" />
      <circle cx="6" cy="9" r="1.6" fill="#7fe3b4" />
    </svg>
  );
}

/** Larger wordmark-adjacent version with a hollow/filled node mix for the header. */
export function GraphLogo({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden="true">
      <line x1="6" y1="7" x2="13" y2="13" stroke="#7fe3b4" strokeWidth="1.4" />
      <line x1="13" y1="13" x2="21" y2="6" stroke="#7fe3b4" strokeWidth="1.4" />
      <line x1="13" y1="13" x2="17" y2="21" stroke="#7fe3b4" strokeWidth="1.4" />
      <circle cx="6" cy="7" r="2.6" fill="#0b0c0d" stroke="#7fe3b4" strokeWidth="1.4" />
      <circle cx="13" cy="13" r="3.2" fill="#7fe3b4" />
      <circle cx="21" cy="6" r="2.6" fill="#0b0c0d" stroke="#7fe3b4" strokeWidth="1.4" />
      <circle cx="17" cy="21" r="2.6" fill="#0b0c0d" stroke="#7fe3b4" strokeWidth="1.4" />
    </svg>
  );
}
