const fs = require('fs')
const source = fs.readFileSync(process.argv[2], 'utf8')
const stripped =
  source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\n+/, '')
    .replace(/\s+$/, '') + '\n'
process.stdout.write(stripped)
