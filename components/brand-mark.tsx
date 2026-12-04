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
      <rect x="0" y="0" width="40" height="40" fill="#0b0b0b" />
      <text
        x="20"
        y="29"
        textAnchor="middle"
        fontFamily="var(--font-sans), sans-serif"
        fontSize="25"
        fontWeight="600"
        fill="#ffffff"
      >
        S
      </text>
      <circle cx="33" cy="7" r="3" fill="#f09819" />
    </svg>
  );
}
