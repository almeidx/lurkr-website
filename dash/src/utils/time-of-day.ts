import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";

/** The hour (0-23) on the user's clock: the Worker itself runs in UTC, so it goes by the timezone Cloudflare resolved for the request. */
const getLocalHour = createIsomorphicFn()
	.server(() => {
		const { cf } = getRequest() as Request & { cf?: { timezone?: string } };

		return Number(
			new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: cf?.timezone }).format(
				new Date(),
			),
		);
	})
	.client(() => new Date().getHours());

function timeOfDay() {
	const hour = getLocalHour();

	if (hour >= 5 && hour < 12) return "morning";
	if (hour >= 12 && hour < 17) return "afternoon";
	if (hour >= 17 && hour < 20) return "evening";
	return "night";
}

export function greeting(name: string) {
	const time = timeOfDay();
	return `Good ${time === "night" ? "evening" : time}, ${name}!`;
}

/** E.g. `"this morning"`. */
export function timePeriod() {
	const time = timeOfDay();
	return time === "night" ? "tonight" : `this ${time}`;
}
