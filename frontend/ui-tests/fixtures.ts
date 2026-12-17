import { expect, test as base } from '@playwright/test';

const LOCAL_HOSTS = ['localhost', '127.0.0.1'];

type Options = {
	/** Extra hostnames a test may reach, e.g. a pinned CDN it exists to verify. */
	allowedHosts: string[];
};

// Keep UI test runs hermetic: only the preview server and WireMock are reachable.
// Third-party requests (Umami analytics script, Esri map tiles) are aborted, because
// a hanging external host delays the page's "load" event and times out page.goto —
// which is exactly what happened on GitHub runners. Opt a host back in with
// test.use({ allowedHosts: [...] }).
export const test = base.extend<Options>({
	allowedHosts: [[], { option: true }],
	context: async ({ context, allowedHosts }, use) => {
		const allowed = new Set([...LOCAL_HOSTS, ...allowedHosts]);
		await context.route(
			(url) => !allowed.has(url.hostname),
			(route) => route.abort()
		);
		await use(context);
	}
});

export { expect };
