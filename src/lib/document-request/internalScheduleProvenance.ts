/** Durable synthetic marker stored in intake submission_json (independent of allowlist). */
export const INTERNAL_SYNTHETIC_PROVENANCE = 'production-internal-synthetic-v1' as const;

export type SyntheticIntakeMarker = {
  synthetic_lane: typeof INTERNAL_SYNTHETIC_PROVENANCE;
};

export function parseSyntheticIntakeMarker(submissionJson: string): SyntheticIntakeMarker | null {
  try {
    const json = JSON.parse(submissionJson) as Record<string, unknown>;
    if (json.synthetic_lane === INTERNAL_SYNTHETIC_PROVENANCE) {
      return { synthetic_lane: INTERNAL_SYNTHETIC_PROVENANCE };
    }
    return null;
  } catch {
    return null;
  }
}

export function validateProvenanceEnvValue(envValue: string | undefined): boolean {
  return envValue?.trim() === INTERNAL_SYNTHETIC_PROVENANCE;
}
