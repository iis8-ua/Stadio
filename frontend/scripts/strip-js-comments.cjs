const fs = require('fs')

function stripJsComments(source) {
  return (
    source
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/^\n+/, '')
      .replace(/\s+$/, '') + '\n'
  )
}

if (require.main === module) {
  process.stdout.write(stripJsComments(fs.readFileSync(process.argv[2], 'utf8')))
}

module.exports = { stripJsComments }
