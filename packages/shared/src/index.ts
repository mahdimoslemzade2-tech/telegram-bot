/** Shared constants and helpers used across apps and packages. */

export const API_PREFIX = 'api/v1';

export const DEFAULT_STORAGE_QUOTA_BYTES = 500 * 1024 * 1024; // 500 MB

/** SAFE NODE storage cap for LEVEL 2 (temporary encrypted store). */
export const SAFE_NODE_MAX_STORAGE_BYTES = 200 * 1024 * 1024; // 200 MB

/** Battery floor: SAFE NODE stops below this percentage. */
export const SAFE_NODE_MIN_BATTERY_PERCENT = 30;
