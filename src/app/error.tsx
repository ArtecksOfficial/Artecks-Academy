"use client";

import Link from "next/link";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-[#0E1E3A] flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <div className="text-6xl font-extrabold text-[#C49A4A] mb-4">😵</div>
        <h1 className="text-2xl font-bold text-white mb-2">
          Something went wrong
        </h1>
        <p className="text-white/50 text-sm mb-8 leading-relaxed">
          An unexpected error occurred. You can try again or go back to the homepage.
          <br />
          發生了意外錯誤，你可以重試或回到首頁。
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={reset}
            className="bg-[#C49A4A] hover:bg-[#D4AE63] text-[#0E1E3A] font-semibold py-3 px-6 rounded-xl transition-colors text-sm"
          >
            Try again · 重試
          </button>
          <Link
            href="/"
            className="bg-white/10 hover:bg-white/15 text-white font-semibold py-3 px-6 rounded-xl transition-colors text-sm border border-white/10"
          >
            Homepage · 首頁
          </Link>
        </div>
      </div>
    </div>
  );
}
