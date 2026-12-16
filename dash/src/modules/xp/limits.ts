import { Time } from "@/utils/time.ts";

// What the bot accepts for the settings XP is earned by, which the dashboard edits and the calculator works with

export const MIN_XP_GAIN_INTERVAL = 10 * Time.Seconds;
export const MAX_XP_GAIN_INTERVAL = 24 * Time.Hours;

export const MIN_XP_PER_MESSAGE = 1;
export const MAX_XP_PER_MESSAGE = 1000;

export const MIN_XP_MULTIPLIER_VALUE = 0.01;
export const MAX_XP_MULTIPLIER_VALUE = 5;
