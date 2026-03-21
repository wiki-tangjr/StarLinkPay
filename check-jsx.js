const fs = require('fs');
const content = fs.readFileSync('src/pages/AdminDashboard.jsx', 'utf-8');
const lines = content.split('\n');

let stack = [];
let inString = false;
let stringChar = null;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];

  for (let j = 0; j < line.length; j++) {
    const c = line[j];
    const prev = j > 0 ? line[j-1] : '';

    // Track strings
    if ((c === '"' || c === "'" || c === '`') && prev !== '\\') {
      if (!inString) {
        inString = true;
        stringChar = c;
      } else if (c === stringChar) {
        inString = false;
      }
    }

    if (inString) continue;

    // Track JSX tags
    if (c === '<' && line[j+1] !== '/' && line[j+1] !== '!' && line[j+1] !== '?') {
      // Opening tag
      const tagMatch = line.substring(j).match(/^<(\w+)/);
      if (tagMatch) {
        const tagName = tagMatch[1];
        // Check if self-closing
        if (!line.substring(j).match(/\/\s*>/)) {
          stack.push({ tag: tagName, line: i+1 });
        }
      }
    } else if (c === '<' && line[j+1] === '/') {
      // Closing tag
      const tagMatch = line.substring(j).match(/^<\/(\w+)/);
      if (tagMatch) {
        const tagName = tagMatch[1];
        if (stack.length > 0 && stack[stack.length-1].tag === tagName) {
          stack.pop();
        } else {
          console.log(`Mismatch at line ${i+1}: closing </${tagName}> but stack has:`, stack[stack.length-1]);
        }
      }
    }
  }
}

if (stack.length > 0) {
  console.log('Unclosed tags:');
  stack.forEach(item => console.log(`  <${item.tag}> at line ${item.line}`));
} else {
  console.log('All tags are properly closed');
}
