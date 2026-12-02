import { cookies } from "next/headers";
import { getActiveWrappedYear, WRAPPED_NOTICE_COOKIE } from "@/utils/wrapped.ts";
import { WrappedNotice } from "./wrapped-notice.tsx";

export async function WrappedNoticeContainer() {
	const cookieJar = await cookies();

	// oxlint-disable-next-line react/purity -- server component: notice window must be evaluated per request
	const year = getActiveWrappedYear(new Date());

	if (year === null || cookieJar.get(WRAPPED_NOTICE_COOKIE)?.value === String(year)) {
		return null;
	}

	return <WrappedNotice year={year} />;
}
