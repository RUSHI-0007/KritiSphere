/**
 * KritiSphere Envelope Allocation Engine
 * Splits incoming client payments into priority buckets:
 * 1. Wage reserve for N weeks
 * 2. Materials needed in next 14 days
 * 3. Dealer bills due in next 14 days
 * 4. Overhead items
 * 5. SAFE-TO-WITHDRAW (remainder)
 * Guarantees that the sum of all buckets + safeToWithdraw === totalPayment!
 */

import { EnvelopeAllocation } from './types';

export interface EnvelopeNeeds {
  wageReserveNeeded: number;
  materialsNext14dNeeded: number;
  dealerDues14dNeeded: number;
  overheadsNeeded: number;
}

export function allocatePaymentEnvelope(
  paymentAmount: number,
  needs: EnvelopeNeeds
): EnvelopeAllocation {
  if (paymentAmount <= 0) {
    return {
      totalPayment: 0,
      wageReserve: 0,
      materialsNext14d: 0,
      dealerDues14d: 0,
      overheads: 0,
      safeToWithdraw: 0,
      shortfalls: {
        wageShortfall: needs.wageReserveNeeded,
        materialShortfall: needs.materialsNext14dNeeded,
        dealerShortfall: needs.dealerDues14dNeeded,
      },
    };
  }

  let remaining = paymentAmount;

  // 1. Wage Reserve (Priority 1)
  const wageAllocated = Math.min(remaining, needs.wageReserveNeeded);
  remaining -= wageAllocated;

  // 2. Materials for next 14 days (Priority 2)
  const materialsAllocated = Math.min(remaining, needs.materialsNext14dNeeded);
  remaining -= materialsAllocated;

  // 3. Dealer dues in next 14 days (Priority 3)
  const dealersAllocated = Math.min(remaining, needs.dealerDues14dNeeded);
  remaining -= dealersAllocated;

  // 4. Overheads (Priority 4)
  const overheadsAllocated = Math.min(remaining, needs.overheadsNeeded);
  remaining -= overheadsAllocated;

  // 5. Safe to withdraw (Priority 5 - Unallocated remainder)
  const safeToWithdraw = remaining;

  // Calculate shortfalls
  const wageShortfall = Math.max(0, needs.wageReserveNeeded - wageAllocated);
  const materialShortfall = Math.max(0, needs.materialsNext14dNeeded - materialsAllocated);
  const dealerShortfall = Math.max(0, needs.dealerDues14dNeeded - dealersAllocated);

  return {
    totalPayment: paymentAmount,
    wageReserve: wageAllocated,
    materialsNext14d: materialsAllocated,
    dealerDues14d: dealersAllocated,
    overheads: overheadsAllocated,
    safeToWithdraw,
    shortfalls: {
      wageShortfall,
      materialShortfall,
      dealerShortfall,
    },
  };
}
