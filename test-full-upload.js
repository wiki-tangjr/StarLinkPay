const http = require('http');

// 第一步：创建一个测试类目
async function createCategory() {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({
      name: 'TestCategory',
      description: 'Test',
      sortOrder: 1
    });

    const options = {
      hostname: 'localhost',
      port: 3000,
      path: '/api/categories',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          const result = JSON.parse(body);
          console.log('✓ 类目创建成功:', result.id);
          resolve(result.id);
        } catch (e) {
          reject(e);
        }
      });
    });

    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

// 第二步：上传图片
async function uploadImage(categoryId) {
  return new Promise((resolve, reject) => {
    const pngBuffer = Buffer.from([
      0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D,
      0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
      0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xDE, 0x00, 0x00, 0x00,
      0x0C, 0x49, 0x44, 0x41, 0x54, 0x08, 0x99, 0x63, 0xF8, 0xCF, 0xC0, 0x00,
      0x00, 0x00, 0x03, 0x00, 0x01, 0x8D, 0xB4, 0x6E, 0x3B, 0x00, 0x00, 0x00,
      0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82
    ]);

    const boundary = '----WebKitFormBoundary7MA4YWxkTrZu0gW';
    const body = [];

    body.push(`--${boundary}`);
    body.push('Content-Disposition: form-data; name="image"; filename="test.png"');
    body.push('Content-Type: image/png');
    body.push('');
    body.push(pngBuffer.toString('binary'));

    body.push(`--${boundary}`);
    body.push('Content-Disposition: form-data; name="uploadType"');
    body.push('');
    body.push('category');

    body.push(`--${boundary}`);
    body.push('Content-Disposition: form-data; name="customName"');
    body.push('');
    body.push('TestCategory');

    body.push(`--${boundary}--`);
    body.push('');

    const bodyStr = body.join('\r\n');
    const bodyBuffer = Buffer.from(bodyStr, 'binary');

    const options = {
      hostname: 'localhost',
      port: 3000,
      path: '/api/upload',
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'Content-Length': bodyBuffer.length
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          console.log('✓ 图片上传成功:', result.url);
          resolve(result.url);
        } catch (e) {
          reject(e);
        }
      });
    });

    req.on('error', reject);
    req.write(bodyBuffer);
    req.end();
  });
}

// 第三步：更新类目的 icon
async function updateCategory(categoryId, iconUrl) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({ icon: iconUrl });

    const options = {
      hostname: 'localhost',
      port: 3000,
      path: `/api/categories/${categoryId}`,
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          const result = JSON.parse(body);
          console.log('✓ 类目更新成功:', result);
          resolve(result);
        } catch (e) {
          reject(e);
        }
      });
    });

    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

// 执行完整流程
(async () => {
  try {
    console.log('开始测试完整上传流程...\n');
    const categoryId = await createCategory();
    const iconUrl = await uploadImage(categoryId);
    await updateCategory(categoryId, iconUrl);
    console.log('\n✓ 完整流程测试成功！');
  } catch (error) {
    console.error('✗ 测试失败:', error.message);
  }
})();
