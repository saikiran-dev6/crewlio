import assert from "node:assert/strict";
import test from "node:test";
import { splitProjectPayment } from "../src/payments/payment.service";

test("splits INR 10,000 according to Crewlio MVP model", () => {
  const split = splitProjectPayment(10000);

  assert.equal(split.developerShare, 7000);
  assert.equal(split.studentCashShare, 1000);
  assert.equal(split.rewardPoolAmount, 500);
  assert.equal(split.platformCommission, 1500);
});
