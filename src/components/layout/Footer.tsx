export default function Footer() {
  const year = 2026;
  return (
    <footer className="mt-16 border-t border-gray-200 bg-gray-50">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
        <p className="text-sm text-gray-500">
          © {year} 微山湖 AI 攻略站 · 仅供参考
        </p>
        <div className="flex items-center gap-4 text-sm text-gray-500">
          <a href="#" className="hover:text-teal-600">GitHub</a>
          <a href="#" className="hover:text-teal-600">微信</a>
          <a href="#" className="hover:text-teal-600">邮箱</a>
        </div>
        <p className="text-xs text-gray-400">备案占位（ICP 备案号）</p>
      </div>
    </footer>
  );
}
