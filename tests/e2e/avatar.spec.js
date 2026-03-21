import { test, expect } from '@playwright/test';

test.describe('User Avatar System', () => {
  test('should display user avatar after login', async ({ page }) => {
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

    // 检查头像是否显示
    const avatarImg = page.locator('img[alt="avatar"]').first();
    await expect(avatarImg).toBeVisible();

    // 检查头像 src 是否是本地路径
    const avatarSrc = await avatarImg.getAttribute('src');
    expect(avatarSrc).toContain('/uploads/avatars/');

    console.log('✓ Avatar displayed successfully:', avatarSrc);
  });

  test('should display admin avatar in sidebar', async ({ page }) => {
    // 访问管理员登录页面
    await page.goto('/tannel12478/login');

    // 填写登录信息
    await page.fill('input[placeholder*="用户名"]', 'admin');
    await page.fill('input[placeholder*="密码"]', 'password');

    // 点击登录按钮
    await page.click('button:has-text("登录")');

    // 等待重定向到管理后台
    await page.waitForURL('**/admin/**');

    // 检查侧边栏头像是否显示
    const sidebarAvatar = page.locator('img[alt="admin"]').first();
    await expect(sidebarAvatar).toBeVisible();

    // 检查头像 src
    const avatarSrc = await sidebarAvatar.getAttribute('src');
    expect(avatarSrc).toContain('/uploads/avatars/');

    console.log('✓ Admin avatar displayed in sidebar:', avatarSrc);
  });

  test('should create user with avatar on registration', async ({ page }) => {
    // 访问注册页面
    await page.goto('/register');

    // 生成唯一的用户名
    const username = `testuser_${Date.now()}`;

    // 填写注册信息
    await page.fill('input[placeholder*="用户名"]', username);
    await page.fill('input[placeholder*="密码"]', 'testpass123');
    await page.fill('input[placeholder*="确认密码"]', 'testpass123');

    // 点击注册按钮
    await page.click('button:has-text("注册")');

    // 等待重定向到仪表板
    await page.waitForURL('**/dashboard');

    // 检查头像是否显示
    const avatarImg = page.locator('img[alt="avatar"]').first();
    await expect(avatarImg).toBeVisible();

    // 检查头像 src 是否是本地路径
    const avatarSrc = await avatarImg.getAttribute('src');
    expect(avatarSrc).toContain('/uploads/avatars/');

    console.log('✓ New user registered with avatar:', avatarSrc);
  });

  test('should display avatar in navbar', async ({ page }) => {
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

    // 检查导航栏中的头像
    const navbarAvatar = page.locator('a[href="/dashboard"] img').first();
    await expect(navbarAvatar).toBeVisible();

    // 检查头像 src
    const avatarSrc = await navbarAvatar.getAttribute('src');
    expect(avatarSrc).toContain('/uploads/avatars/');

    console.log('✓ Avatar displayed in navbar:', avatarSrc);
  });
});
