import { statusStyle, type ScoreStatus } from "@/lib/score-presentation";

export function ScoreStatusChip({
  status,
  label,
  className = "",
}: {
  status: ScoreStatus;
  label?: string;
  className?: string;
}) {
  const style = statusStyle(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10.5px] font-semibold leading-4 ${style.soft} ${style.text} ${style.border} ${className}`}
    >
      <span
        aria-hidden="true"
        className={`size-1.5 rounded-full ${style.dot}`}
      />
      {label ?? style.label}
    </span>
  );
}
