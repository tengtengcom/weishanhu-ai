import Link from "next/link";

const navLinks = [
  { href: "/", label: "首页" },
  { href: "/posts", label: "攻略" },
  { href: "/chat", label: "AI 助手" },
];

export default function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-xl font-bold text-teal-600">微山湖</span>
          <span className="hidden text-sm font-medium text-gray-500 sm:inline">· AI 智能攻略</span>
        </Link>
        <nav className="flex items-center gap-4 sm:gap-6">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-gray-600 transition-colors hover:text-teal-600"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
