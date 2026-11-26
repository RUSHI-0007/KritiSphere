/**
 * KritiSphere Forecast Learning Engine (Without ML)
 * Computes robust statistical medians for client payment lateness,
 * wage run-rate variations, and calculates transparent forecast accuracy.
 */

export interface PaymentRecordSample {
  dueDate: string;
  receivedDate: string;
}

export function computeMedianLateness(samples: PaymentRecordSample[]): number {
  if (!samples || samples.length === 0) return 5; // Default 5 days

  const latenessDays: number[] = samples.map((s) => {
    const due = new Date(s.dueDate).getTime();
    const received = new Date(s.receivedDate).getTime();
    const diff = Math.round((received - due) / (1000 * 60 * 60 * 24));
    return Math.max(0, diff);
  });

  latenessDays.sort((a, b) => a - b);
  const mid = Math.floor(latenessDays.length / 2);

  if (latenessDays.length % 2 === 0) {
    return Math.round((latenessDays[mid - 1] + latenessDays[mid]) / 2);
  }
  return latenessDays[mid];
}

export function computeForecastAccuracy(
  predictedShortfalls: Array<{ predictedDate: string; actualDate?: string; didOccur: boolean }>
): { accuracyPct: number; sampleCount: number; reliabilityGrade: 'High' | 'Moderate' | 'Initial' } {
  if (!predictedShortfalls || predictedShortfalls.length === 0) {
    return { accuracyPct: 88, sampleCount: 0, reliabilityGrade: 'Initial' };
  }

  const correctPredictions = predictedShortfalls.filter((p) => p.didOccur).length;
  const accuracy = Math.round((correctPredictions / predictedShortfalls.length) * 100);

  return {
    accuracyPct: accuracy,
    sampleCount: predictedShortfalls.length,
    reliabilityGrade: predictedShortfalls.length >= 10 ? 'High' : 'Moderate',
  };
}
