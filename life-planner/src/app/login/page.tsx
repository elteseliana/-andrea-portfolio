import type { Metadata } from "next";
import { Suspense } from "react";
import { FlowerVase } from "@/components/Illustrations";
import { LoginCard } from "./LoginCard";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-5 py-10">
      <Suspense>
        <LoginCard />
      </Suspense>
      <FlowerVase className="pointer-events-none absolute -bottom-4 -right-4 w-40 opacity-90 md:w-56" />
    </main>
  );
}
