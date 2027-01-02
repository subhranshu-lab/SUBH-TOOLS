import Link from "next/link";

type LogoProps = {
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  asLink?: boolean;
};

const sizes = {
  sm: { mark: 28, text: "text-xl" },
  md: { mark: 36, text: "text-[28px]" },
  lg: { mark: 56, text: "text-4xl" },
} as const;

export function LogoMark({
  size = 36,
  label,
}: {
  size?: number;
  label?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      className="shrink-0"
    >
      <path
        d="M6 19V6h13M45 6h13v13M58 45v13H45M19 58H6V45"
        fill="none"
        stroke="var(--ink)"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M20 40A12 12 0 0 1 44 40Z" fill="var(--logo-sun)" />
      <path
        d="M32 25v-4M21.4 29.4l-2.8-2.8M42.6 29.4l2.8-2.8"
        fill="none"
        stroke="var(--logo-sun)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <rect x="16" y="43.5" width="32" height="3" rx="1.5" fill="var(--ink)" />
    </svg>
  );
}

export default function Logo({
  size = "md",
  showWordmark = true,
  asLink = true,
}: LogoProps) {
  const { mark, text } = sizes[size];
  const content = (
    <>
      <LogoMark size={mark} label={showWordmark ? undefined : "Subh Tools"} />
      {showWordmark && (
        <span
          className={`font-heading font-semibold leading-none tracking-tight text-ink ${text}`}
        >
          Subh<i className="ml-[3px] font-medium">Tools</i>
        </span>
      )}
    </>
  );

  if (!asLink) {
    return <span className="inline-flex items-center gap-2.5">{content}</span>;
  }

  return (
    <Link
      href="/"
      aria-label="Subh Tools home"
      className="inline-flex min-h-11 items-center gap-2.5 no-underline"
    >
      {content}
    </Link>
  );
}
