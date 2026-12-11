/** App icon — chord sheet on teal (matches public/favicon.svg). */
export function AppMark({
  size = 32,
  className = '',
}: {
  size?: number
  className?: string
}) {
  const cream = '#f5f0e8'
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden
    >
      <rect width="32" height="32" rx="8" fill="#0d9488" />
      <rect
        x="7.5"
        y="6.5"
        width="17"
        height="19"
        rx="2.25"
        stroke={cream}
        strokeWidth="1.65"
      />
      <path
        d="M10 12h12M10 15.5h12M10 19h12"
        stroke={cream}
        strokeWidth="1.15"
        strokeLinecap="round"
        opacity="0.55"
      />
      <ellipse
        cx="13"
        cy="22.5"
        rx="2.4"
        ry="1.85"
        transform="rotate(-18 13 22.5)"
        fill={cream}
      />
      <ellipse
        cx="19.5"
        cy="20.5"
        rx="2.4"
        ry="1.85"
        transform="rotate(-18 19.5 20.5)"
        fill={cream}
      />
      <path
        d="M14.8 22.2v-6.2M21.3 20.2v-4.2"
        stroke={cream}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}