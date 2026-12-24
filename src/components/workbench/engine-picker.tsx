import type { useLlmStatus } from "@/components/use-llm-status";
import type { EngineChoice } from "@/lib/analyze";
import { cn } from "@/lib/utils";

interface Props {
  value: EngineChoice;
  onChange: (engine: EngineChoice) => void;
  llm: ReturnType<typeof useLlmStatus>;
  disabled: boolean;
}

export function EnginePicker({ value, onChange, llm, disabled }: Props) {
  const ready = llm?.available ?? false;
  const options = [
    {
      id: "auto",
      title: "Auto",
      hint: ready ? "AI when available, otherwise rules" : "Rules (the AI isn't available online)",
    },
    { id: "llm", title: "AI model", hint: (ready ? llm?.label : llm?.reason) ?? "Checking…" },
    { id: "rules", title: "Offline rules", hint: "No AI, no network. Same answer every time." },
  ] as const;

  return (
    <fieldset disabled={disabled}>
      <legend className="mb-2 text-[1.05rem] font-bold">Who reads it?</legend>
      <div className="grid gap-2">
        {options.map(({ id, title, hint }) => {
          const unavailable = id === "llm" && !ready;
          return (
            <label
              key={id}
              className={cn(
                "flex cursor-pointer gap-3 rounded-[4px] border-2 p-3 transition-colors",
                value === id ? "border-ink bg-sheet" : "border-transparent bg-paper-2 hover:border-ink-2",
                unavailable && "cursor-not-allowed opacity-65 hover:border-transparent",
              )}
            >
              <input
                type="radio"
                name="engine"
                value={id}
                checked={value === id}
                disabled={unavailable}
                onChange={() => onChange(id)}
                className="mt-1 accent-[var(--color-violet)]"
              />
              <span>
                <span className="block text-[0.98rem] font-semibold">{title}</span>
                <span className="block text-[0.84rem] leading-snug text-ink-2">{hint}</span>
              </span>
            </label>
          );
        })}
      </div>
      {llm && !ready && (
        <p className="mt-3 rounded-[4px] bg-warn-bg px-4 py-3 text-[0.88rem] text-warn">
          <strong className="font-semibold">The AI model doesn&apos;t work on the online version.</strong> It
          runs only when BriefReady is started on your own computer with a model set up. Here, the rules
          engine reads every message.
        </p>
      )}
    </fieldset>
  );
}

export function PrivacyNote({ id, usesAi, llm }: { id: string; usesAi: boolean; llm: Props["llm"] }) {
  let note =
    "This engine runs on the server and sends your text nowhere else. Nothing is stored; the last brief is kept only in this browser.";
  if (usesAi && llm?.local) {
    note =
      "The text goes to a model running on your own machine. Nothing is stored; the last brief is kept only in this browser.";
  } else if (usesAi) {
    note = `Client messages can be confidential. With the AI engine your text is sent to an external AI service (${llm?.provider ?? "the configured provider"}). Don't paste secrets. Nothing is stored on our server.`;
  }
  return (
    <p id={id} className="mt-4 text-[0.88rem] text-ink-2">
      <strong className="font-semibold text-ink">Privacy:</strong> {note}
    </p>
  );
}
