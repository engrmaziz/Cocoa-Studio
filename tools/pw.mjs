import { chromium } from '/workspace/cocoa-studio-by-esha/web/node_modules/playwright-core/index.mjs';
export const launch = (extra = []) => chromium.launch({ executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', ...extra] });
