import { paymentSplitConfig } from "./payment.constants";

export function splitProjectPayment(totalAmount: number) {
  const percentTotal =
    paymentSplitConfig.developerSharePercent +
    paymentSplitConfig.studentCashPercent +
    paymentSplitConfig.rewardPoolPercent +
    paymentSplitConfig.platformCommissionPercent;

  if (percentTotal !== 100) {
    throw new Error("Payment split percentages must total 100.");
  }

  const round = (value: number) => Math.round(value * 100) / 100;

  return {
    totalAmount,
    developerShare: round(totalAmount * (paymentSplitConfig.developerSharePercent / 100)),
    studentCashShare: round(totalAmount * (paymentSplitConfig.studentCashPercent / 100)),
    rewardPoolAmount: round(totalAmount * (paymentSplitConfig.rewardPoolPercent / 100)),
    platformCommission: round(totalAmount * (paymentSplitConfig.platformCommissionPercent / 100))
  };
}
