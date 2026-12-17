import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginCard } from "./LoginCard";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-5">
      {/* court lines */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.07]" aria-hidden>
        <defs>
          <pattern id="court" width="220" height="220" patternUnits="userSpaceOnUse">
            <path d="M0 110H220M110 0V220" stroke="#2F6B4F" strokeWidth="2" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#court)" />
      </svg>
      <Suspense>
        <LoginCard />
      </Suspense>
    </main>
  );
}
