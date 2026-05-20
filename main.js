import { spawn } from 'child_process'
import chokidar from 'chokidar'
let botProcess
const startBot = () => {
  if (botProcess) botProcess.kill()
  console.log('🚀 Menjalankan NoirD Bot...')
  botProcess = spawn('node', ['mm.js'], { stdio: 'inherit' })
}
// File atau folder yang mau di-watch
const filesToWatch = [
  './mm.js',
  './setting/settings.js',
  './plugins'
]

// Init watcher
const watcher = chokidar.watch(filesToWatch, {
  ignoreInitial: true,
  usePolling: false,
  interval: 300
})
// Event change/create/delete
let reloadTimeout
watcher.on('all', (event, path) => {
  console.log(`♻️ Perubahan terdeteksi [${event}] di: ${path}`)
  if (reloadTimeout) clearTimeout(reloadTimeout)
  reloadTimeout = setTimeout(() => startBot(), 600)
})
// Jalankan bot pertama kali
startBot()