/**
 * Calls `onChange` when the `theme` cookie, which the dashboard and the docs share, may have changed outside this page.
 * Returns the function that stops it.
 */
export function subscribeToThemeCookie(onChange: () => void) {
	// Another tab, of either site. Browsers from before 2025 may lack it: there, the tab catches up once it is looked at
	const store = "cookieStore" in window ? window.cookieStore : null;
	store?.addEventListener("change", onChange);
	document.addEventListener("visibilitychange", onChange);
	// A page restored from the back/forward cache missed what happened in between
	addEventListener("pageshow", onChange);

	return () => {
		store?.removeEventListener("change", onChange);
		document.removeEventListener("visibilitychange", onChange);
		removeEventListener("pageshow", onChange);
	};
}
