import { execSync } from 'child_process'
import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'fs'
import { join } from 'path'
import { fileURLToPath } from 'url'

const SCRIPT_DIR = fileURLToPath(new URL('.', import.meta.url))

const MILKDOWN_DIR = join(SCRIPT_DIR, '..', 'milkdown')
const API_DIR = join(SCRIPT_DIR, '..', 'docs', 'api')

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
    const files = readdirSync(sourceDir).filter((file) => file.endsWith('.md'))
    // Like `cp *.md`, stop when there is no file to copy.
    if (files.length === 0) throw new Error(`No markdown files in ${sourceDir}`)
    for (const file of files) {
      copyFileSync(join(sourceDir, file), join(API_DIR, file))
    }

    console.log('Done!')
  } catch (error) {
    console.error('Error:', error)
    process.exit(1)
  }
}

main()
