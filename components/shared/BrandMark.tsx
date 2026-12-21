export default function BrandMark({ size = 22 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="28" height="28" rx="6" fill="var(--ink)" />
      <path
        d="M4.5 15H9L11.8 8.5L15.4 19.5L18.4 12.2L20.1 15H23.5"
        stroke="var(--bg)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="20" y="5" width="3.5" height="3.5" rx="0.75" fill="var(--accent)" />
    </svg>
  );
}
