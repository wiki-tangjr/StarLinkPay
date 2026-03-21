const fs = require('fs');
const content = fs.readFileSync('src/pages/AdminDashboard.jsx', 'utf-8');
const lines = content.split('\n');

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  let singleQuotes = 0;
  let doubleQuotes = 0;
  let backticks = 0;

  for (let j = 0; j < line.length; j++) {
    const c = line[j];
    const prev = j > 0 ? line[j-1] : '';

    if (c === "'" && prev !== '\\') singleQuotes++;
    if (c === '"' && prev !== '\\') doubleQuotes++;
    if (c === '`' && prev !== '\\') backticks++;
  }

  if ((singleQuotes % 2 !== 0 || doubleQuotes % 2 !== 0 || backticks % 2 !== 0) && line.trim().length > 0) {
    console.log(`Line ${i+1}: sq=${singleQuotes}, dq=${doubleQuotes}, bt=${backticks}`);
    if (i >= 2690 && i <= 2920) {
      console.log(`  >>> ${line.substring(0, 80)}`);
    }
  }
}
