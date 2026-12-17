import { RacketSketch } from "./Illustrations";
import { Card, PageHeader, type Tone } from "./ui";

export function ComingSoon({ title, phase, subtitle, bullets, tone = "plum" }: { title: string; phase: number; subtitle: string; bullets: string[]; tone?: Tone }) {
  return (
    <div>
      <PageHeader title={title} subtitle={subtitle} />
      <Card tone={tone}>
        <div className="flex flex-col items-center px-2 py-6 text-center">
          <RacketSketch className="mb-2 w-20" />
          <span className="mb-3 rounded-full bg-card/90 px-3 py-1 text-xs font-bold uppercase tracking-wider text-muted">
            Arrives in Phase {phase}
          </span>
          <p className="font-script text-[2.4rem] leading-none text-green-deep">Being built</p>
          <ul className="mt-4 space-y-1.5 text-left text-sm text-muted">
            {bullets.map((b) => (
              <li key={b} className="flex gap-2">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-rose" />
                {b}
              </li>
            ))}
          </ul>
        </div>
      </Card>
    </div>
  );
}
