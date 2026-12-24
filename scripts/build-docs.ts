import { execSync } from 'child_process'
import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'fs'
import { join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = fileURLToPath(new URL('.', import.meta.url))

const MILKDOWN_DIR = join(__dirname, '..', 'milkdown')
const API_DIR = join(__dirname, '..', 'docs', 'api')

async function main() {
  try {
    console.log('Getting milkdown...')
    execSync('git submodule update --remote', { stdio: 'inherit' })

    // Change to milkdown directory
    process.chdir(MILKDOWN_DIR)

    // Run pnpm install
    console.log('Installing dependencies...')
    execSync('pnpm install', { stdio: 'inherit' })

    // Build TypeScript files
    console.log('Building TypeScript files...')
    execSync('pnpm --filter=@milkdown/dev exec tsc', { stdio: 'inherit' })
    execSync('pnpm --filter=@milkdown/docs build', { stdio: 'inherit' })

    // Ensure api directory exists
    if (!existsSync(API_DIR)) {
      mkdirSync(API_DIR, { recursive: true })
    }

    // Copy files from milkdown/docs/lib to api directory
    const sourceDir = join(MILKDOWN_DIR, 'docs', 'lib')
    console.log('Copying files...')

    // Copy all markdown files. Do not use a shell, so that paths with spaces work.
    for (const file of readdirSync(sourceDir)) {
      if (file.endsWith('.md')) {
        copyFileSync(join(sourceDir, file), join(API_DIR, file))
      }
    }

    console.log('Done!')
  } catch (error) {
    console.error('Error:', error)
    process.exit(1)
  }
}

main()
