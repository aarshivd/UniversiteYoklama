const fs = require('fs');
const path = require('path');

function walk(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(function(file) {
        file = path.join(dir, file);
        const stat = fs.statSync(file);
        if (stat && stat.isDirectory()) {
            results = results.concat(walk(file));
        } else {
            if (file.endsWith('.ts') || file.endsWith('.tsx')) {
                results.push(file);
            }
        }
    });
    return results;
}

const files = walk('./src');
const importStmt = "import { getNow } from '@/utils/timeUtils';\n";

files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');
    if (content.includes(importStmt)) {
        // remove all occurrences of the import statement
        let newContent = content.split(importStmt).join('');
        // add it once at the very top
        newContent = importStmt + newContent;
        if (content !== newContent) {
            fs.writeFileSync(file, newContent, 'utf8');
        }
    }
});
