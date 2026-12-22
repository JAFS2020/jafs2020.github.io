import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env['CI'],
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4300',
    // Draws WebGL without a graphics card, as in GitHub Actions.
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'], channel: 'chrome', viewport: { width: 360, height: 780 } },
    },
  ],
  webServer: {
    command: 'npx sirv dist/portfolio/browser --port 4300 --quiet',
    url: 'http://localhost:4300',
    reuseExistingServer: !process.env['CI'],
  },
});
