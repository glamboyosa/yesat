export const TagMark = ({ size = 26 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <path
      fill="oklch(0.83 0.215 148)"
      fillRule="evenodd"
      d="M9 0h14l9 9v23H0V9zM16 5.5a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2z"
    />
    <path
      d="M9.5 21.2l4.6 4.6 8.4-8.8"
      fill="none"
      stroke="oklch(0.17 0.006 250)"
      strokeWidth="3.6"
    />
  </svg>
)
