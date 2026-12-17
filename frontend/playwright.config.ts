import { defineConfig, devices } from '@playwright/test';

const WIREMOCK_URL = 'http://localhost:8080';
const API_DOCS_PORT = 4174;
export const API_DOCS_URL = `http://localhost:${API_DOCS_PORT}/`;

export default defineConfig({
	testMatch: '**/*.ui.{ts,js}',
	// html report is uploaded as a CI artifact; list keeps the console output readable
	reporter: [['list'], ['html', { open: 'never' }]],
	use: {
		baseURL: 'http://localhost:4173',
		trace: 'retain-on-failure'
	},
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
	webServer: [
		{
			command: 'docker compose up',
			url: `${WIREMOCK_URL}/__admin/mappings`,
			reuseExistingServer: true
		},
		{
			command: 'npm run build && npm run preview',
			port: 4173,
			env: { VITE_API_BASE_URL: WIREMOCK_URL }
		},
		{
			// backend's static API docs page, for redoc.ui.ts
			command: `node ui-tests/serve-api-docs.mjs ${API_DOCS_PORT}`,
			url: API_DOCS_URL
		}
	]
});
