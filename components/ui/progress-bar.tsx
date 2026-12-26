export function ProgressBar({
  label,
  value,
  max,
  valueText,
}: {
  label: string
  value: number
  max: number
  /** What a screen reader says instead of a percentage */
  valueText: string
}) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={valueText}
      className="h-3 w-full overflow-hidden rounded-full border border-input bg-card"
    >
      <div
        className="h-full border-r-4 border-primary bg-primary transition-[width] duration-300 forced-colors:border-[Highlight] forced-colors:bg-[Highlight]"
        style={{ width: `${(value / max) * 100}%` }}
      />
    </div>
  )
}
