const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

async function testMobileLayout() {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  });

  const page = await context.newPage();
  const screenshotDir = path.join(__dirname, 'mobile-screenshots');
  if (!fs.existsSync(screenshotDir)) fs.mkdirSync(screenshotDir, { recursive: true });

  try {
    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    // 截图1: 顶部
    await page.screenshot({ path: path.join(screenshotDir, 'top.png'), fullPage: false });

    // 滚动到商品区
    await page.evaluate(() => window.scrollTo(0, 600));
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(screenshotDir, 'products.png'), fullPage: false });

    // 滚动到教程区
    await page.evaluate(() => window.scrollTo(0, 1800));
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(screenshotDir, 'tutorials.png'), fullPage: false });

    // 滚动到评论区
    await page.evaluate(() => window.scrollTo(0, 2800));
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(screenshotDir, 'comments.png'), fullPage: false });

    console.log('截图完成');
  } finally {
    await context.close();
    await browser.close();
  }
}

testMobileLayout();
