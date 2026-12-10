export const APPROXIMATE_MESSAGES_TOOLTIP =
	"The amount of messages you need to write into a valid leveling enabled channel, assuming each one is counted as exp. gain, and assuming your exp. gain is a perfect average between the min and max XP per message values";

export const ESTIMATED_TIME_TOOLTIP =
	"How long it would take at the pace you picked. It counts only messages that earn XP, so a message sent during the cooldown of the one before it doesn't bring the day any closer";

export const PACE_TOOLTIP =
	"How many of your messages a day earn XP. Only one message per cooldown does, so a burst of messages in the same minute counts as one";

export const EXPERIENCE_REQUIRED_TOOLTIP =
	"The total amount of exp. needed to get from the current level to the desired one, which is set by the XP curve";

export const XP_GAIN_INTERVAL_TOOLTIP =
	"The cooldown in seconds between messages that count for leveling. After sending a message, a user must wait this duration before another message will grant XP. This prevents spamming";

export const XP_RANGE_TOOLTIP =
	"The range of base XP earned per valid message. Whenever a user sends a message (after the cooldown), they gain a random amount of XP between the Min and Max values inclusive";

export const LEVELING_MULTIPLIER_TOOLTIP =
	"A global multiplier applied to the base XP generated per message. For example, if a message generates 20 XP and the multiplier is 2.0, the user will actually receive 40 XP";

export const XP_CURVE_TOOLTIP =
	"The formula for the total XP a level requires, where n is the level. Servers use the Lurkr curve unless an admin picked another preset or set custom coefficients in the dashboard";
