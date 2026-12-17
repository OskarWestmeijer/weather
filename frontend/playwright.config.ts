import { defineConfig, devices } from '@playwright/test';

const WIREMOCK_URL = 'http://localhost:8080';

export default defineConfig({
	testMatch: '**/*.e2e.{ts,js}',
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
		}
	]
});
