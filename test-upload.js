const fs = require('fs');
const path = require('path');
const FormData = require('form-data');
const fetch = require('node-fetch');

async function testUpload() {
  try {
    // 创建一个测试图片
    const testImagePath = path.join(__dirname, 'test-image.png');
    
    // 创建一个简单的 PNG 文件（1x1 像素）
    const pngBuffer = Buffer.from([
      0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D,
      0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
      0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xDE, 0x00, 0x00, 0x00,
      0x0C, 0x49, 0x44, 0x41, 0x54, 0x08, 0x99, 0x63, 0xF8, 0xCF, 0xC0, 0x00,
      0x00, 0x00, 0x03, 0x00, 0x01, 0x8D, 0xB4, 0x6E, 0x3B, 0x00, 0x00, 0x00,
      0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82
    ]);
    
    fs.writeFileSync(testImagePath, pngBuffer);
    console.log('✓ 测试图片已创建');

    // 创建 FormData
    const form = new FormData();
    form.append('image', fs.createReadStream(testImagePath));
    form.append('uploadType', 'product');

    // 发送请求
    const response = await fetch('http://localhost:3000/api/upload', {
      method: 'POST',
      body: form,
      headers: form.getHeaders()
    });

    const data = await response.json();
    console.log('✓ 上传响应:', data);

    if (data.success) {
      console.log('✓ 上传成功！URL:', data.url);
    } else {
      console.log('✗ 上传失败:', data.error);
    }

    // 清理
    fs.unlinkSync(testImagePath);
  } catch (error) {
    console.error('✗ 测试失败:', error.message);
  }
}

testUpload();
