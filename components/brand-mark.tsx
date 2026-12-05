export function BrandMark({
  size = 34,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex shrink-0 overflow-hidden ${className}`}
      style={{ width: size, height: size }}
    >
      <img
        src="/brand/logo-mark.png"
        alt=""
        width={size}
        height={size}
        loading="eager"
        decoding="async"
        className="size-full object-contain"
      />
    </span>
  );
}
