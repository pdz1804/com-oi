import { defineConfig } from '@playwright/test';

const CI = !!process.env.CI;

/** The test machine on GitHub has no graphics card, so WebGL is drawn by the processor there. */
const software = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const graphicsCard = ['--enable-gpu', '--ignore-gpu-blocklist'];
if (process.platform === 'win32') graphicsCard.push('--use-angle=d3d11');
const noWebGL = ['--disable-gpu', '--disable-webgl', '--disable-3d-apis'];

/**
 * On a computer with a graphics card: every test in the full 3D game.
 * On CI: every rule in the mode the game falls back to without WebGL, then the `@3d` tests on slow software WebGL.
 */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: CI ? 240_000 : 120_000,
  fullyParallel: true,
  workers: CI ? 2 : 3,
  retries: CI ? 1 : 0,
  forbidOnly: CI,
  reporter: CI ? [['list'], ['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.COM_OI_URL ?? 'http://127.0.0.1:5189/',
    viewport: { width: 390, height: 844 },
    contextOptions: { reducedMotion: 'reduce' },
    actionTimeout: CI ? 60_000 : 20_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: CI
    ? [
        { name: 'flat', grepInvert: /@3d/, use: { launchOptions: { args: noWebGL } } },
        { name: 'software-3d', grep: /@3d/, use: { launchOptions: { args: software } } },
      ]
    : [
        { name: '3d', grepInvert: /@flat/, use: { channel: 'chrome', launchOptions: { args: graphicsCard } } },
        { name: 'flat', grep: /@flat/, use: { channel: 'chrome', launchOptions: { args: noWebGL } } },
      ],
  webServer: {
    command: 'pnpm build && pnpm preview',
    url: 'http://127.0.0.1:5189/',
    reuseExistingServer: !CI,
    timeout: 120_000,
  },
});
