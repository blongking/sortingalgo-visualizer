import { defineConfig, devices } from '@playwright/test';

// Production preview: vite build + vite preview. PORT lets runs in parallel worktrees each serve their own build.
const PORT = Number(process.env.PORT ?? 4173);
const BASE_URL = process.env.BASE_URL ?? `http://localhost:${PORT}`;
// The cookie banner only shows in builds that send analytics. e2e/a11y.spec.ts checks the pages with it
// showing on a second build made with a placeholder GA ID (requests to Google are stubbed in the test),
// so every other spec keeps a build without it. A deployed preview (BASE_URL) has the banner already.
const CONSENT_PORT = PORT + 100;
const CONSENT_URL = process.env.BASE_URL ?? `http://localhost:${CONSENT_PORT}`;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['html', { open: 'never' }], ['github']] : 'list',
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    locale: 'es-AR',
    timezoneId: 'America/Argentina/Buenos_Aires',
    colorScheme: 'light',
    // Canvas demos (hero, module previews) animate with requestAnimationFrame; reduced motion
    // makes them render their last frame, so tests don't race an animation.
    reducedMotion: 'reduce',
  },
  webServer: process.env.BASE_URL
    ? undefined
    : [
        {
          command: `pnpm build && pnpm preview --port ${PORT} --strictPort`,
          url: BASE_URL,
          // Never reuse: a stale server on the port would be tested instead of this build.
          // A busy port fails fast with "port in use"; kill the stale process.
          reuseExistingServer: false,
          timeout: 120_000,
        },
        {
          command: `pnpm exec vite build --outDir dist-consent --emptyOutDir && pnpm preview --outDir dist-consent --port ${CONSENT_PORT} --strictPort`,
          env: { VITE_GA_ID: 'G-E2E0000000' },
          url: CONSENT_URL,
          reuseExistingServer: false,
          timeout: 120_000,
        },
      ],
  // Overrides go AFTER the device spread, or the device preset wins.
  projects: [
    { name: 'iphone', use: { ...devices['iPhone 15'] } },
    { name: 'ipad', use: { ...devices['iPad Pro 11'] } },
    { name: 'ipad-landscape', use: { ...devices['iPad Pro 11 landscape'] } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
  ],
});
