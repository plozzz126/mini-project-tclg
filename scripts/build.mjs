// Сборка всех мини-проектов в один сайт: dist/mp1 … dist/mp9 + главная страница.
import { execSync } from 'node:child_process'
import { cpSync, rmSync, mkdirSync } from 'node:fs'

const PROJECTS = ['mp1', 'mp2', 'mp3', 'mp4', 'mp5', 'mp6', 'mp7', 'mp8', 'mp9']
const run = (cmd, cwd) => execSync(cmd, { cwd, stdio: 'inherit' })

rmSync('dist', { recursive: true, force: true })
mkdirSync('dist')
for (const p of PROJECTS) {
  console.log(`\n=== ${p} ===`)
  run('npm ci', p)
  run('npm run build', p)
  cpSync(`${p}/dist`, `dist/${p}`, { recursive: true })
}
cpSync('site', 'dist', { recursive: true })
console.log('\nГотово: dist/')
