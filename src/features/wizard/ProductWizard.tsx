"use client";

import { yupResolver } from "@hookform/resolvers/yup";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { type FieldErrors, FormProvider, useForm } from "react-hook-form";
import { useAddProductMutation } from "@/services/productsApi";
import { useAppDispatch } from "@/store/hooks";
import { toastAdded } from "@/store/slices/toastSlice";
import { buildProductPayload } from "./buildProductPayload";
import { productWizardSchema, type ProductWizardValues } from "./schemas";
import { Stepper } from "./Stepper";
import { BasicInfoStep } from "./steps/BasicInfoStep";
import { PricingStep } from "./steps/PricingStep";
import { ReviewStep } from "./steps/ReviewStep";
import { ShippingStep } from "./steps/ShippingStep";
import { EMPTY_WIZARD_VALUES, REVIEW_STEP, STEP_FIELDS, WIZARD_STEPS } from "./wizardConfig";

export function ProductWizard() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [step, setStep] = useState(1);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [addProduct, { isLoading: isSubmitting }] = useAddProductMutation();
  const methods = useForm<ProductWizardValues>({
    resolver: yupResolver(productWizardSchema),
    defaultValues: EMPTY_WIZARD_VALUES,
    mode: "onTouched",
  });

  function goToStep(next: number) {
    setStep(next);
    window.scrollTo({ top: 0 });
  }

  async function goNext() {
    const valid = await methods.trigger(STEP_FIELDS[step], { shouldFocus: true });
    if (valid) goToStep(step + 1);
  }

  async function onSubmit(values: ProductWizardValues) {
    setSubmitError(null);
    try {
      const created = await addProduct(buildProductPayload(values)).unwrap();
      dispatch(
        toastAdded({
          type: "success",
          message: `"${created.title}" was created (ID ${created.id}).`,
        }),
      );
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

  return (
    <FormProvider {...methods}>
      <div className="flex flex-col gap-6">
        <Stepper currentStep={step} />

        <form
          noValidate
          onSubmit={
            step === REVIEW_STEP
              ? methods.handleSubmit(onSubmit, onInvalid)
              : (event) => {
                  // Enter key on steps 1-3 goes to the next step
                  event.preventDefault();
                  goNext();
                }
          }
          className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6"
        >
          <h2 className="mb-5 text-lg font-semibold">{WIZARD_STEPS[step - 1]}</h2>

          {step === 1 && <BasicInfoStep />}
          {step === 2 && <PricingStep />}
          {step === 3 && <ShippingStep />}
          {step === REVIEW_STEP && <ReviewStep onEdit={goToStep} />}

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
                Next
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
