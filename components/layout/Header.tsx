import Link from "next/link";
import PageContainer from "./PageContainer";

const navigation = [
  { href: "/#tools", label: "Tools" },
  { href: "/exams", label: "Exams" },
  { href: "/about", label: "About" },
];

export default function Header() {
  return (
    <header className="border-b-2 border-ink">
      <PageContainer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center font-heading text-xl font-bold text-ink underline-offset-4 hover:underline"
        >
          Subh Tools
        </Link>
        <nav aria-label="Main navigation" className="flex flex-wrap gap-x-5 gap-y-2">
          {navigation.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="text-sm text-ink underline-offset-4 hover:underline"
            >
              {label}
            </Link>
          ))}
        </nav>
      </PageContainer>
    </header>
  );
}
