const fs = require('fs')
const os = require('os')
const path = require('path')
const { spawnSync } = require('child_process')
const { stripJsComments } = require('./strip-js-comments.cjs')

const frontendDir = path.resolve(__dirname, '..')
const rootDir = path.resolve(frontendDir, '..')
const contractPath = path.join(rootDir, 'docs', 'api', 'openapi.yaml')
const schemaPath = path.join(frontendDir, 'src', 'api', 'schema.d.ts')
const cliPath = path.join(frontendDir, 'node_modules', 'openapi-typescript', 'bin', 'cli.js')

if (!fs.existsSync(contractPath)) {
  console.error('ERROR: no existe docs/api/openapi.yaml')
  process.exit(1)
}

if (!fs.existsSync(schemaPath)) {
  console.error('ERROR: falta frontend/src/api/schema.d.ts; ejecuta npm --prefix frontend run api:types')
  process.exit(1)
}

const tmpFile = path.join(os.tmpdir(), `stadio-schema-${process.pid}.ts`)

try {
  const result = spawnSync(process.execPath, [cliPath, contractPath, '-o', tmpFile], {
    cwd: frontendDir,
    stdio: 'inherit',
  })

  if (result.status !== 0) {
    process.exit(result.status ?? 1)
  }

  const generated = stripJsComments(fs.readFileSync(tmpFile, 'utf8'))
  const current = stripJsComments(fs.readFileSync(schemaPath, 'utf8'))

  if (generated !== current) {
    console.error(
      'ERROR: los tipos de frontend/src/api/schema.d.ts están desactualizados respecto a docs/api/openapi.yaml',
    )
    process.exit(1)
  }

  console.log('Tipos OpenAPI sincronizados')
} finally {
  fs.rmSync(tmpFile, { force: true })
}
