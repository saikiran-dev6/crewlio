export type PaymentSplitConfig = {
  developerSharePercent: number;
  studentCashPercent: number;
  rewardPoolPercent: number;
  platformCommissionPercent: number;
};

export type PaymentSplit = {
  totalAmount: number;
  developerShare: number;
  studentCashShare: number;
  rewardPoolAmount: number;
  platformCommission: number;
};

export const defaultPaymentSplitConfig: PaymentSplitConfig = {
  developerSharePercent: 70,
  studentCashPercent: 10,
  rewardPoolPercent: 5,
  platformCommissionPercent: 15
};

export function calculatePaymentSplit(
  totalAmount: number,
  config: PaymentSplitConfig = defaultPaymentSplitConfig
): PaymentSplit {
  const percentTotal =
    config.developerSharePercent +
    config.studentCashPercent +
    config.rewardPoolPercent +
    config.platformCommissionPercent;

  if (percentTotal !== 100) {
    throw new Error("Payment split percentages must total 100.");
  }

  const round = (value: number) => Math.round(value * 100) / 100;

  return {
    totalAmount,
    developerShare: round(totalAmount * (config.developerSharePercent / 100)),
    studentCashShare: round(totalAmount * (config.studentCashPercent / 100)),
    rewardPoolAmount: round(totalAmount * (config.rewardPoolPercent / 100)),
    platformCommission: round(totalAmount * (config.platformCommissionPercent / 100))
  };
}
