import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#0E1E3A] flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <div className="text-8xl font-extrabold text-[#C49A4A] mb-4">404</div>
        <h1 className="text-2xl font-bold text-white mb-2">
          Page not found
        </h1>
        <p className="text-white/50 text-sm mb-8 leading-relaxed">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
          <br />
          找不到此頁面，可能已被移除或網址有誤。
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/"
            className="bg-[#C49A4A] hover:bg-[#D4AE63] text-[#0E1E3A] font-semibold py-3 px-6 rounded-xl transition-colors text-sm"
          >
            Go to homepage · 回首頁
          </Link>
          <Link
            href="/sessions"
            className="bg-white/10 hover:bg-white/15 text-white font-semibold py-3 px-6 rounded-xl transition-colors text-sm border border-white/10"
          >
            Browse sessions · 瀏覽課程
          </Link>
        </div>
      </div>
    </div>
  );
}
