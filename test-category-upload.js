const http = require('http');
const fs = require('fs');
const path = require('path');

// 创建一个简单的 PNG 文件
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

// 添加 image 字段
body.push(`--${boundary}`);
body.push('Content-Disposition: form-data; name="image"; filename="test.png"');
body.push('Content-Type: image/png');
body.push('');
body.push(pngBuffer.toString('binary'));

// 添加 uploadType 字段
body.push(`--${boundary}`);
body.push('Content-Disposition: form-data; name="uploadType"');
body.push('');
body.push('category');

// 添加 customName 字段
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
  res.on('data', (chunk) => {
    data += chunk;
  });
  res.on('end', () => {
    console.log('Status:', res.statusCode);
    console.log('Response:', data);
  });
});

req.on('error', (error) => {
  console.error('Error:', error);
});

req.write(bodyBuffer);
req.end();
