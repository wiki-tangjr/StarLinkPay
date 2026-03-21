const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  // Intercept network requests to see what's being sent
  await page.on('request', request => {
    if (request.url().includes('/api/products/')) {
      console.log('\n📤 Request:', request.method(), request.url());
      console.log('   Body:', request.postDataJSON ? JSON.stringify(request.postDataJSON(), null, 2) : 'N/A');
    }
  });

  await page.on('response', response => {
    if (response.url().includes('/api/products/')) {
      console.log('\n📥 Response:', response.status(), response.url());
      response.json().then(data => {
        console.log('   Body:', JSON.stringify(data, null, 2));
      }).catch(() => {});
    }
  });

  try {
    console.log('🔍 测试商品规格修改（带网络监控）...\n');

    // 1. 导航到管理后台登录页
    console.log('1️⃣ 导航到管理后台登录页...');
    await page.goto('http://localhost:5173/tannel12478/login', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);

    // 2. 输入账号和密码
    console.log('2️⃣ 输入账号和密码...');
    const inputs = await page.locator('input').all();
    await inputs[0].fill('admin');
    await inputs[1].fill('password');
    await page.waitForTimeout(500);

    // 3. 点击登录按钮
    console.log('3️⃣ 点击登录按钮...');
    const loginButton = await page.locator('button:has-text("登录")').first();
    await loginButton.click();
    await page.waitForTimeout(5000);

    // 4. 点击"商品配置"菜单展开子菜单
    console.log('4️⃣ 点击"商品配置"菜单展开子菜单...');
    const productConfigButton = await page.locator('button:has-text("商品配置")').first();
    await productConfigButton.click();
    await page.waitForTimeout(1000);

    // 5. 点击"商品规格"子菜单
    console.log('5️⃣ 点击"商品规格"子菜单...');
    const specButtons = await page.locator('button:has-text("商品规格")').all();
    if (specButtons.length > 0) {
      await specButtons[0].click();
      await page.waitForTimeout(3000);
    }

    // 6. 查找编辑按钮
    console.log('6️⃣ 查找编辑按钮...');
    const editButtons = await page.locator('button[title="编辑"]').all();
    console.log(`   找到 ${editButtons.length} 个编辑按钮`);

    if (editButtons.length > 0) {
      console.log('\n7️⃣ 测试商品规格修改...');

      // 点击第一个编辑按钮
      console.log('   点击第一个编辑按钮...');
      await editButtons[0].click();
      await page.waitForTimeout(2000);

      // 检查对话框
      const modal = await page.locator('text=编辑商品').isVisible().catch(() => false);
      console.log(`   编辑对话框打开: ${modal}`);

      if (modal) {
        // 获取所有输入框
        const numberInputs = await page.locator('input[type="number"]').all();
        console.log(`   找到 ${numberInputs.length} 个数字输入框`);

        if (numberInputs.length > 0) {
          // 修改第一个数字输入框
          const value = await numberInputs[0].inputValue();
          console.log(`   当前值: ${value}`);

          const newValue = (parseInt(value) || 100) + 1;
          console.log(`   修改为: ${newValue}`);

          await numberInputs[0].fill(newValue.toString());
          await page.waitForTimeout(500);

          // 点击保存
          console.log('   点击保存修改...');
          const saveButton = await page.locator('button:has-text("保存修改")').first();
          await saveButton.click();
          await page.waitForTimeout(3000);

          // 检查结果
          const success = await page.locator('text=修改成功').isVisible().catch(() => false);
          const error = await page.locator('text=修改失败').isVisible().catch(() => false);

          console.log(`   ✅ 修改成功: ${success}`);
          console.log(`   ❌ 修改失败: ${error}`);

          if (error) {
            const errorMsg = await page.locator('text=修改失败').textContent();
            console.log(`   错误信息: ${errorMsg}`);
          }

          // 等待一段时间查看页面状态
          await page.waitForTimeout(2000);
        }
      }
    }

    console.log('\n✅ 测试完成!');

  } catch (error) {
    console.error('❌ 测试出错:', error.message);
    console.error(error.stack);
  } finally {
    await browser.close();
  }
})();
