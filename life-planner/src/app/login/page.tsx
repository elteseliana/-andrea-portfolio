import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginCard } from "./LoginCard";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="dreamy relative grid min-h-dvh place-items-center overflow-hidden px-5">
      {/* soft floating circles */}
      <div aria-hidden className="absolute -left-20 top-10 size-72 rounded-full bg-white/40 blur-2xl" />
      <div aria-hidden className="absolute -right-16 bottom-10 size-80 rounded-full bg-lavender/40 blur-3xl" />
      <div aria-hidden className="absolute left-1/3 top-2/3 size-40 rounded-full bg-sky/40 blur-2xl" />
      <Suspense>
        <LoginCard />
      </Suspense>
    </main>
  );
}
