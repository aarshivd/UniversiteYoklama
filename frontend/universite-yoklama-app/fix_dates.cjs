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
let changedFiles = 0;

files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');
    
    // Check if new Date() is in the file (but not in timeUtils.ts itself)
    if (file.includes('timeUtils.ts')) return;
    if (content.includes('new Date()')) {
        // add import if not exists
        if (!content.includes('getNow')) {
            const importStmt = "import { getNow } from '@/utils/timeUtils';\n";
            // insert after last import
            const lastImportIndex = content.lastIndexOf('import ');
            if (lastImportIndex !== -1) {
                const endOfLastImport = content.indexOf('\n', lastImportIndex);
                content = content.slice(0, endOfLastImport + 1) + importStmt + content.slice(endOfLastImport + 1);
            } else {
                content = importStmt + content;
            }
        }
        
        // replace
        content = content.replace(/new Date\(\)/g, 'getNow()');
        
        fs.writeFileSync(file, content, 'utf8');
        changedFiles++;
    }
});

console.log('Modified files:', changedFiles);
