const fs = require('fs');
const content = fs.readFileSync('src/pages/AdminDashboard.jsx', 'utf-8');
const lines = content.split('\n');

for (let i = 2689; i < 2920; i++) {
  const line = lines[i];
  let quoteCount = 0;
  let backtickCount = 0;

  for (let j = 0; j < line.length; j++) {
    const c = line[j];
    const prev = j > 0 ? line[j-1] : '';

    if (c === '"' && prev !== '\\') quoteCount++;
    if (c === '`' && prev !== '\\') backtickCount++;
  }

  if (quoteCount % 2 !== 0 || backtickCount % 2 !== 0) {
    console.log(`Line ${i+1}: quotes=${quoteCount}, backticks=${backtickCount}`);
    console.log(`  ${line.substring(0, 100)}`);
  }
}
