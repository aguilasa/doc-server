// Types for scripts/release.mjs, so tests/release.test.ts imports it typed.
export function nextVersion(old: string, bump: string): string;
export function section(text: string, version: string): string | undefined;
export function dateUnreleased(text: string, version: string, date: string): string;
