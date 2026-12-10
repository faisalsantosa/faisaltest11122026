// The task asks for a 20% simulated failure on update/delete requests.
// Can be changed with NEXT_PUBLIC_SIMULATED_FAILURE_RATE (tests set it to 0).
export const SIMULATED_FAILURE_RATE = Number(
  process.env.NEXT_PUBLIC_SIMULATED_FAILURE_RATE ?? "0.2",
);

const METHODS_THAT_CAN_FAIL = ["PUT", "PATCH", "DELETE"];

export function shouldSimulateFailure(
  method: string,
  rate: number = SIMULATED_FAILURE_RATE,
  random: number = Math.random(),
): boolean {
  return METHODS_THAT_CAN_FAIL.includes(method.toUpperCase()) && random < rate;
}
