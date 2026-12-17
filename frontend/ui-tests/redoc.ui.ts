import { API_DOCS_URL } from '../playwright.config';
import { expect, test } from './fixtures';

// The backend serves src/main/resources/public/index.html as its API docs, rendering
// weather-api.yml with Redoc from the CDN. When the unpinned "latest" bundle moved to an
// ES module, the page silently went blank — so this test loads the real pinned CDN bundle.
test.use({ allowedHosts: ['cdn.redoc.ly'] });

test('renders the API docs with redoc', async ({ page }) => {
	await page.goto(API_DOCS_URL);

	await expect(page.getByRole('heading', { name: 'Weather-Api', level: 1 })).toBeVisible();
	// one entry per operation in weather-api.yml (redoc v3 lists them collapsed by method + path)
	for (const path of ['/locations', '/weather', '/overview']) {
		await expect(page.getByRole('link', { name: `get ${path}`, exact: true })).toBeVisible();
	}
});
