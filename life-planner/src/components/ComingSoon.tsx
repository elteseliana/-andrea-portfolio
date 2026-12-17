import { Sparkles } from "lucide-react";
import { Card, IconBubble, PageHeader, type Tone } from "./ui";

export function ComingSoon({ title, phase, subtitle, bullets, tone = "lavender" }: { title: string; phase: number; subtitle: string; bullets: string[]; tone?: Tone }) {
  return (
    <div>
      <PageHeader title={title} subtitle={subtitle} />
      <Card tone={tone}>
        <div className="flex flex-col items-center px-2 py-6 text-center">
          <div className="mb-3">
            <IconBubble tone={tone} size="lg">
              <Sparkles size={22} />
            </IconBubble>
          </div>
          <span className="mb-3 rounded-full bg-white/80 px-3 py-1 text-xs font-bold uppercase tracking-wider text-muted">
            Arrives in Phase {phase}
          </span>
          <p className="title-serif text-2xl text-ink">Being built</p>
          <ul className="mt-4 space-y-1.5 text-left text-sm text-muted">
            {bullets.map((b) => (
              <li key={b} className="flex gap-2">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-blush" />
                {b}
              </li>
            ))}
          </ul>
        </div>
      </Card>
    </div>
  );
}
