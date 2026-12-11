"use client";

import { yupResolver } from "@hookform/resolvers/yup";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { type FieldErrors, FormProvider, useForm } from "react-hook-form";
import { useAddProductMutation } from "@/services/productsApi";
import { loadDraft } from "@/lib/draftStorage";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { toastAdded } from "@/store/slices/toastSlice";
import {
  draftCleared,
  draftDiscarded,
  draftLoaded,
  draftResumed,
  draftSaved,
  selectDraft,
  selectDraftStatus,
  wizardClosed,
} from "@/store/slices/wizardDraftSlice";
import { buildProductPayload } from "./buildProductPayload";
import { DraftPrompt } from "./DraftPrompt";
import { productWizardSchema, type ProductWizardValues } from "./schemas";
import { Stepper } from "./Stepper";
import { BasicInfoStep } from "./steps/BasicInfoStep";
import { PricingStep } from "./steps/PricingStep";
import { ReviewStep } from "./steps/ReviewStep";
import { ShippingStep } from "./steps/ShippingStep";
import { EMPTY_WIZARD_VALUES, REVIEW_STEP, STEP_FIELDS, WIZARD_STEPS } from "./wizardConfig";

const DRAFT_SAVE_DELAY_MS = 500;

export function ProductWizard() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [step, setStep] = useState(1);
  // set by the Edit buttons on the review step: Next then goes straight back there
  const [editingFromReview, setEditingFromReview] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [addProduct, { isLoading: isSubmitting }] = useAddProductMutation();
  const methods = useForm<ProductWizardValues>({
    resolver: yupResolver(productWizardSchema),
    defaultValues: EMPTY_WIZARD_VALUES,
    mode: "onTouched",
  });
  const draft = useAppSelector(selectDraft);
  const draftStatus = useAppSelector(selectDraftStatus);
  const { getValues, reset, subscribe } = methods;
  // read by the autosave, so changing the step doesn't restart it
  const stepRef = useRef(step);
  useEffect(() => {
    stepRef.current = step;
  }, [step]);

  // read the saved draft after mount (localStorage is not available on the server)
  useEffect(() => {
    dispatch(draftLoaded(loadDraft()));
    return () => {
      dispatch(wizardClosed());
    };
  }, [dispatch]);

  // autosave while editing, debounced so we don't write on every key press
  useEffect(() => {
    if (draftStatus !== "editing") return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    let unsaved: ProductWizardValues | null = null;

    function saveNow() {
      clearTimeout(timer);
      if (unsaved) dispatch(draftSaved(unsaved, stepRef.current));
      unsaved = null;
    }

    const unsubscribe = subscribe({
      formState: { values: true, isDirty: true },
      callback: ({ values, isDirty }) => {
        clearTimeout(timer);
        // reset() also lands here, only save real edits
        unsaved = isDirty ? values : null;
        if (unsaved) timer = setTimeout(saveNow, DRAFT_SAVE_DELAY_MS);
      },
    });

    // don't lose the last key presses on refresh, close or leaving the page
    window.addEventListener("pagehide", saveNow);
    return () => {
      window.removeEventListener("pagehide", saveNow);
      unsubscribe();
      saveNow();
    };
  }, [draftStatus, subscribe, dispatch]);

  function resumeDraft() {
    if (!draft) return;
    reset({ ...EMPTY_WIZARD_VALUES, ...structuredClone(draft.values) });
    setStep(draft.step);
    setEditingFromReview(false);
    dispatch(draftResumed());
  }

  // Next keeps hidden routes mounted (cacheComponents), so the old form state
  // can still be here when coming back. Reset it explicitly.
  function startOver() {
    reset(EMPTY_WIZARD_VALUES);
    setStep(1);
    setEditingFromReview(false);
    setSubmitError(null);
  }

  function discardDraft() {
    startOver();
    dispatch(draftDiscarded());
  }

  function goToStep(next: number) {
    stepRef.current = next;
    setStep(next);
    if (next === REVIEW_STEP) setEditingFromReview(false);
    dispatch(draftSaved(getValues(), next));
    window.scrollTo({ top: 0 });
  }

  async function goNext() {
    const valid = await methods.trigger(STEP_FIELDS[step], { shouldFocus: true });
    if (valid) goToStep(editingFromReview ? REVIEW_STEP : step + 1);
  }

  function editStep(next: number) {
    setEditingFromReview(true);
    goToStep(next);
  }

  async function onSubmit(values: ProductWizardValues) {
    setSubmitError(null);
    try {
      const created = await addProduct(buildProductPayload(values)).unwrap();
      dispatch(draftCleared());
      dispatch(
        toastAdded({
          type: "success",
          message: `"${created.title}" was created.`,
        }),
      );
      startOver();
      router.push("/products");
    } catch {
      setSubmitError("Could not create the product. Please try again.");
    }
  }

  // shouldn't happen after the step checks, but go back to the first step with an error
  function onInvalid(errors: FieldErrors<ProductWizardValues>) {
    const errorStep = [1, 2, 3].find((s) =>
      STEP_FIELDS[s].some((field) => field.split(".")[0] in errors),
    );
    if (errorStep) goToStep(errorStep);
  }

  if (draftStatus === "loading") return null;

  if (draftStatus === "prompt" && draft) {
    return <DraftPrompt draft={draft} onResume={resumeDraft} onDiscard={discardDraft} />;
  }

  return (
    <FormProvider {...methods}>
      <div className="flex flex-col gap-6">
        <Stepper currentStep={step} />

        <form
          noValidate
          onSubmit={(event) => {
            if (step === REVIEW_STEP) return methods.handleSubmit(onSubmit, onInvalid)(event);
            // Enter key on steps 1-3 goes to the next step
            event.preventDefault();
            goNext();
          }}
          className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6"
        >
          <h2 className="mb-5 text-lg font-semibold">{WIZARD_STEPS[step - 1]}</h2>

          {step === 1 && <BasicInfoStep />}
          {step === 2 && <PricingStep />}
          {step === 3 && <ShippingStep />}
          {step === REVIEW_STEP && <ReviewStep onEdit={editStep} />}

          {submitError && (
            <p role="alert" className="mt-5 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {submitError}
            </p>
          )}

          <div className="mt-8 flex justify-between gap-3 border-t border-zinc-100 pt-5">
            <button
              type="button"
              onClick={() => goToStep(step - 1)}
              disabled={step === 1 || isSubmitting}
              className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-50 disabled:invisible"
            >
              Back
            </button>
            {step < REVIEW_STEP ? (
              <button
                type="button"
                onClick={goNext}
                className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
              >
                {editingFromReview ? "Back to review" : "Next"}
              </button>
            ) : (
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-60"
              >
                {isSubmitting ? "Creating…" : "Create product"}
              </button>
            )}
          </div>
        </form>
      </div>
    </FormProvider>
  );
}
