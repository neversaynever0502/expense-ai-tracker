export default function BrandMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <span
      className={`flex ${className} items-center justify-center rounded-[10px] bg-foreground text-background shadow-sm`}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" className="h-[55%] w-[55%]" fill="none" stroke="currentColor">
        <path
          d="M4 7.5h16M4 12h16M4 16.5h9"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    </span>
  )
}
