// The Academy coin: yellow, with the Artecks "A" (traced from public/logo.png) in the middle.
// Sized with the text around it by default; pass a className to change it.
export default function CoinIcon({ className = "h-[1.25em] w-[1.25em]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false" className={`inline-block shrink-0 align-[-0.25em] ${className}`}>
      <circle cx="50" cy="50" r="49" fill="#D99A00" />
      <circle cx="50" cy="50" r="44" fill="#FFD43B" />
      <circle cx="50" cy="50" r="40" fill="none" stroke="#F2B705" strokeWidth="2" />
      <path transform="translate(50 48) scale(0.27) translate(-114 -174)" fill="#13223F" fillRule="evenodd"
        d="M98 83H134L181 198L65 264H17ZM115 124L70 226L141 186ZM160 225L189 209L211 264H175Z" />
    </svg>
  );
}
