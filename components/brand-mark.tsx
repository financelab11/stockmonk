export function BrandMark({
  size = 34,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <rect
        x="0.5"
        y="0.5"
        width="39"
        height="39"
        rx="9"
        fill="#123f2e"
        stroke="rgba(255,255,255,0.14)"
      />
      <text
        x="18"
        y="28.5"
        textAnchor="middle"
        fontFamily="var(--font-serif), Georgia, 'Times New Roman', serif"
        fontSize="25"
        fontWeight="500"
        fill="#f4f1e8"
      >
        S
      </text>
      <circle cx="30.5" cy="11" r="2.1" fill="#c1842b" />
    </svg>
  );
}
