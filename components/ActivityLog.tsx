import { GraphIcon } from "./GraphIcon";

export interface ActivityEvent {
  id: number;
  verb: "remember" | "recall" | "forget" | "session";
  ok: boolean;
  detail: string;
  time: string;
}

export function ActivityLog({ events }: { events: ActivityEvent[] }) {
  if (events.length === 0) {
    return (
      <div className="text-xs text-[var(--dim)] italic px-3 py-4 text-center">
        No lifecycle events yet — send a message to see remember() and recall() fire live.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5 px-3 py-2 max-h-60 overflow-y-auto scrollbar-thin">
      {events
        .slice()
        .reverse()
        .map((e) => (
          <div
            key={e.id}
            className="flex items-start gap-2 text-xs py-1 border-b border-[var(--line)] last:border-0"
          >
            <span
              className={
                "mt-0.5 flex-shrink-0 " +
                (e.ok ? "text-[var(--accent)]" : "text-[var(--danger)]")
              }
            >
              <GraphIcon size={10} />
            </span>
            <div className="flex-1 min-w-0">
              <span className="font-bold uppercase tracking-wide text-[var(--ink)]">
                {e.verb}()
              </span>
              <span className="text-[var(--dim)]"> — {e.detail}</span>
            </div>
            <span className="text-[var(--dim)] flex-shrink-0">{e.time}</span>
          </div>
        ))}
    </div>
  );
}