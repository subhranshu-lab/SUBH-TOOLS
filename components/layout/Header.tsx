import Link from "next/link";
import InstallApp from "./InstallApp";
import Logo from "./Logo";
import PageContainer from "./PageContainer";

const navigation = [
  { href: "/#tools", label: "Tools" },
  { href: "/exams", label: "Exams" },
  { href: "/about", label: "About" },
];

export default function Header() {
  return (
    <header>
      <PageContainer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-[22px]">
        <Logo size="md" />
        <nav
          aria-label="Main navigation"
          className="flex flex-wrap items-center gap-x-[26px] gap-y-2"
        >
          {navigation.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="text-[15px] font-medium text-muted transition-colors hover:text-ink"
            >
              {label}
            </Link>
          ))}
          <InstallApp />
        </nav>
      </PageContainer>
    </header>
  );
}
