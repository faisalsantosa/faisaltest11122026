"use client";

import { yupResolver } from "@hookform/resolvers/yup";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { productWizardSchema, type ProductWizardValues } from "./schemas";
import { Stepper } from "./Stepper";
import { BasicInfoStep } from "./steps/BasicInfoStep";
import { PricingStep } from "./steps/PricingStep";
import { ShippingStep } from "./steps/ShippingStep";
import { EMPTY_WIZARD_VALUES, REVIEW_STEP, STEP_FIELDS, WIZARD_STEPS } from "./wizardConfig";

export function ProductWizard() {
  const [step, setStep] = useState(1);
  const methods = useForm<ProductWizardValues>({
    resolver: yupResolver(productWizardSchema),
    defaultValues: EMPTY_WIZARD_VALUES,
    mode: "onTouched",
  });

  async function goNext() {
    const valid = await methods.trigger(STEP_FIELDS[step], { shouldFocus: true });
    if (valid) {
      setStep((current) => current + 1);
      window.scrollTo({ top: 0 });
    }
  }

  function goBack() {
    setStep((current) => current - 1);
  }

  return (
    <FormProvider {...methods}>
      <div className="flex flex-col gap-6">
        <Stepper currentStep={step} />

        <form
          noValidate
          onSubmit={(event) => event.preventDefault()}
          className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6"
        >
          <h2 className="mb-5 text-lg font-semibold">{WIZARD_STEPS[step - 1]}</h2>

          {step === 1 && <BasicInfoStep />}
          {step === 2 && <PricingStep />}
          {step === 3 && <ShippingStep />}
          {step === REVIEW_STEP && <p className="text-sm text-zinc-500">Coming soon.</p>}

          <div className="mt-8 flex justify-between gap-3 border-t border-zinc-100 pt-5">
            <button
              type="button"
              onClick={goBack}
              disabled={step === 1}
              className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-50 disabled:invisible"
            >
              Back
            </button>
            {step < REVIEW_STEP && (
              <button
                type="button"
                onClick={goNext}
                className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
              >
                Next
              </button>
            )}
          </div>
        </form>
      </div>
    </FormProvider>
  );
}
