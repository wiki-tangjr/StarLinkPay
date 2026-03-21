const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  try {
    console.log('🔍 开始诊断问题...\n');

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

    // 5. 获取页面内容查看菜单结构
    console.log('5️⃣ 检查菜单结构...');
    const menuButtons = await page.locator('button').all();
    console.log(`   找到 ${menuButtons.length} 个按钮`);

    // 查找所有包含"商品规格"的按钮
    const specButtons = await page.locator('button:has-text("商品规格")').all();
    console.log(`   找到 ${specButtons.length} 个"商品规格"按钮`);

    if (specButtons.length > 0) {
      // 点击第一个"商品规格"按钮
      console.log('6️⃣ 点击"商品规格"按钮...');
      await specButtons[0].click();
      await page.waitForTimeout(3000);
    } else {
      console.log('   ❌ 未找到"商品规格"按钮');
      await page.screenshot({ path: 'debug-menu.png' });
      throw new Error('Menu item not found');
    }

    // 5. 查找编辑按钮
    console.log('5️⃣ 查找编辑按钮...');
    const editButtons = await page.locator('button[title="编辑"]').all();
    console.log(`   找到 ${editButtons.length} 个编辑按钮`);

    if (editButtons.length > 0) {
      console.log('\n6️⃣ 测试商品规格修改...');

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
        }
      }

      // 关闭对话框
      console.log('   关闭对话框...');
      const closeBtn = await page.locator('button').filter({ has: page.locator('svg') }).last();
      await closeBtn.click().catch(() => {});
      await page.waitForTimeout(1000);
    }

    // 7. 点击"商品类目"菜单
    console.log('\n7️⃣ 点击"商品配置"菜单关闭子菜单...');
    const productConfigButton2 = await page.locator('button:has-text("商品配置")').first();
    await productConfigButton2.click();
    await page.waitForTimeout(500);

    console.log('8️⃣ 再次点击"商品配置"菜单展开子菜单...');
    await productConfigButton2.click();
    await page.waitForTimeout(500);

    console.log('9️⃣ 查找"商品类目"按钮...');
    const categoryButtons = await page.locator('button:has-text("商品类目")').all();
    console.log(`   找到 ${categoryButtons.length} 个"商品类目"按钮`);

    if (categoryButtons.length > 0) {
      console.log('🔟 点击"商品类目"按钮...');
      // 使用 force: true 来绕过事件拦截
      await categoryButtons[0].click({ force: true });
      await page.waitForTimeout(3000);
    } else {
      console.log('   ❌ 未找到"商品类目"按钮');
      throw new Error('Category menu item not found');
    }

    // 11. 查找编辑按钮
    console.log('1️⃣1️⃣ 查找编辑按钮...');
    const categoryEditButtons = await page.locator('button[title="编辑"]').all();
    console.log(`   找到 ${categoryEditButtons.length} 个编辑按钮`);

    if (categoryEditButtons.length > 0) {
      console.log('\n1️⃣2️⃣ 测试商品类目图片上传...');

      // 点击第一个编辑按钮
      console.log('   点击第一个编辑按钮...');
      await categoryEditButtons[0].click();
      await page.waitForTimeout(2000);

      // 检查编辑对话框
      const categoryModal = await page.locator('text=编辑类目').isVisible().catch(() => false);
      console.log(`   类目编辑对话框打开: ${categoryModal}`);

      if (categoryModal) {
        // 查找文件上传输入框
        console.log('   查找文件上传输入框...');
        const fileInputs = await page.locator('input[type="file"]').all();
        console.log(`   找到 ${fileInputs.length} 个文件上传框`);

        if (fileInputs.length > 0) {
          // 创建测试图片
          console.log('   创建测试图片...');
          if (!fs.existsSync('c:/tmp')) {
            fs.mkdirSync('c:/tmp', { recursive: true });
          }

          const testImagePath = 'c:/tmp/test.png';
          const pngHeader = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
          fs.writeFileSync(testImagePath, pngHeader);

          // 上传文件
          console.log('   上传测试图片...');
          await fileInputs[0].setInputFiles(testImagePath);
          await page.waitForTimeout(3000);

          // 检查是否有上传成功的提示
          const uploadSuccess = await page.locator('text=上传成功').isVisible().catch(() => false);
          const uploadError = await page.locator('text=上传失败').isVisible().catch(() => false);

          console.log(`   ✅ 上传成功: ${uploadSuccess}`);
          console.log(`   ❌ 上传失败: ${uploadError}`);

          if (uploadError) {
            const errorMsg = await page.locator('text=上传失败').textContent();
            console.log(`   错误信息: ${errorMsg}`);
          }
        }
      }
    }

    console.log('\n✅ 诊断完成!');
    await page.waitForTimeout(5000);

  } catch (error) {
    console.error('❌ 诊断出错:', error.message);
    console.error(error.stack);
  } finally {
    await browser.close();
  }
})();
