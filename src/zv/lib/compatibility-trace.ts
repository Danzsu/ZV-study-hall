export function compatibilityTrace(reads: boolean, writes: boolean) {
  const steps = ['prepare', 'read', 'write'] as const
  return reads && writes
    ? [...steps, 'approve', 'switch', 'smoke'] as const
    : [...steps, 'block', 'alternatives', 'restore-check'] as const
}
