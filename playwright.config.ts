import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './test',
  use: { baseURL: 'http://127.0.0.1:4176', viewport: {width:1280,height:1100},
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath:process.env.CHROMIUM_PATH } : {} },
  webServer: {command:'npm run dev -- --port 4176 --strictPort',url:'http://127.0.0.1:4176',reuseExistingServer:false},
});
