import Link from "next/link";

export function BrandMark() {
  return (
    <Link className="brand" href="/" aria-label="LANCERIVO home">
      <span className="brand-symbol" aria-hidden="true">
        <svg viewBox="0 0 34 34" fill="none">
          <path d="M5 8.5 17 2l12 6.5v17L17 32 5 25.5v-17Z" stroke="currentColor" strokeWidth="2" />
          <path d="m11 21 6-11 6 11M13.4 17h7.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="brand-word">LANCERIVO</span>
    </Link>
  );
}
