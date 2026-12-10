import { type WizardDraft } from "@/store/slices/wizardDraftSlice";
import { WIZARD_STEPS } from "./wizardConfig";

interface DraftPromptProps {
  draft: WizardDraft;
  onResume: () => void;
  onDiscard: () => void;
}

export function DraftPrompt({ draft, onResume, onDiscard }: DraftPromptProps) {
  const title = draft.values.title?.trim() || "Untitled product";
  const savedAt = new Date(draft.savedAt).toLocaleString();

  return (
    <div
      role="alertdialog"
      aria-labelledby="draft-prompt-title"
      className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6"
    >
      <h2 id="draft-prompt-title" className="text-lg font-semibold">
        Resume saved product draft?
      </h2>
      <p className="mt-2 text-sm text-zinc-600">
        You have an unfinished product <span className="font-medium">&quot;{title}&quot;</span> at
        step {draft.step} ({WIZARD_STEPS[draft.step - 1]}), saved {savedAt}.
      </p>
      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={onDiscard}
          className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-50"
        >
          Start over
        </button>
        <button
          type="button"
          onClick={onResume}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
        >
          Resume draft
        </button>
      </div>
    </div>
  );
}
