import { test, expect } from '@playwright/test';

test.describe('User Lifecycle', () => {
  test('should create user and verify avatar file exists', async ({ page, context }) => {
    // 访问注册页面
    await page.goto('/register');

    // 生成唯一的用户名
    const username = `lifecycle_${Date.now()}`;

    // 填写注册信息
    await page.fill('input[placeholder*="用户名"]', username);
    await page.fill('input[placeholder*="密码"]', 'testpass123');
    await page.fill('input[placeholder*="确认密码"]', 'testpass123');

    // 点击注册按钮
    await page.click('button:has-text("注册")');

    // 等待重定向到仪表板
    await page.waitForURL('**/dashboard');

    // 获取头像 URL
    const avatarImg = page.locator('img[alt="avatar"]').first();
    const avatarSrc = await avatarImg.getAttribute('src');

    console.log('✓ User created with avatar:', avatarSrc);

    // 验证头像文件可以访问
    const avatarResponse = await page.goto(avatarSrc);
    expect(avatarResponse.status()).toBe(200);

    console.log('✓ Avatar file is accessible');
  });

  test('should display user info with avatar on dashboard', async ({ page }) => {
    // 访问登录页面
    await page.goto('/');

    // 点击登录按钮
    await page.click('text=登录');

    // 等待登录页面加载
    await page.waitForURL('**/login');

    // 填写登录信息
    await page.fill('input[placeholder*="用户名"]', 'newuser123');
    await page.fill('input[placeholder*="密码"]', 'password123');

    // 点击登录按钮
    await page.click('button:has-text("登录")');

    // 等待重定向到仪表板
    await page.waitForURL('**/dashboard');

    // 检查用户名显示
    await expect(page.locator('text=newuser123')).toBeVisible();

    // 检查头像显示
    const avatarImg = page.locator('img[alt="newuser123"]').first();
    await expect(avatarImg).toBeVisible();

    // 检查注册时间显示
    const createdAtText = page.locator('text=注册时间');
    await expect(createdAtText).toBeVisible();

    console.log('✓ User dashboard displays avatar and registration time');
  });

  test('should display avatar in user card', async ({ page }) => {
    // 访问登录页面
    await page.goto('/');

    // 点击登录按钮
    await page.click('text=登录');

    // 等待登录页面加载
    await page.waitForURL('**/login');

    // 填写登录信息
    await page.fill('input[placeholder*="用户名"]', 'newuser123');
    await page.fill('input[placeholder*="密码"]', 'password123');

    // 点击登录按钮
    await page.click('button:has-text("登录")');

    // 等待重定向到仪表板
    await page.waitForURL('**/dashboard');

    // 等待用户卡片加载
    await page.waitForSelector('img[alt="newuser123"]');

    // 获取用户卡片中的头像
    const userCard = page.locator('text=newuser123').first();
    const avatarInCard = userCard.locator('img').first();

    // 验证头像可见
    await expect(avatarInCard).toBeVisible();

    // 获取头像 src
    const avatarSrc = await avatarInCard.getAttribute('src');
    expect(avatarSrc).toContain('/uploads/avatars/');

    console.log('✓ Avatar displayed in user card:', avatarSrc);
  });
});
