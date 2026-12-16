import { Time } from "@/utils/time.ts";

export const MAX_XP_ANNOUNCE_LEVELS = 100;
export const MIN_XP_ANNOUNCE_LEVEL = 1;
export const MAX_XP_ANNOUNCE_LEVEL = 100;

export const MIN_XP_ANNOUNCE_MINIMUM_LEVEL = 1;
export const MAX_XP_ANNOUNCE_MINIMUM_LEVEL = 500;

export const MIN_XP_ANNOUNCE_MULTIPLE_OF = 1;
export const MAX_XP_ANNOUNCE_MULTIPLE_OF = 250;

export const MAX_XP_DISALLOWED_PREFIX_LENGTH = 25;

export const MIN_XP_GAIN_INTERVAL = 10 * Time.Seconds;
export const MAX_XP_GAIN_INTERVAL = 24 * Time.Hours;

export const MIN_XP_PER_MESSAGE = 1;
export const MAX_XP_PER_MESSAGE = 1000;

export const DEFAULT_XP_MESSAGE = "<:icon_levelup:1086286977118261318> {user} has reached level **{level}**";
export const MIN_XP_MESSAGE_LENGTH = 10;
export const MAX_XP_MESSAGE_LENGTH = 1_800;

export const MIN_XP_ROLE_REWARD_LEVEL = 1;
