// plugins/runtime.js
import { BOT_NUMBER } from '../setting/settings.js'
import { startTime, formatUptime } from '../mm.js'

export default async function runtimePlugin(sock, m, args, prefix) {
  try {
    // Cek command
    if (!m.text?.startsWith(`${prefix}runtime`)) return

    // Hitung uptime
    const uptimeMs = Date.now() - startTime
    const uptimeStr = formatUptime(uptimeMs)

    // Kirim pesan
    await sock.sendMessage(m.key.remoteJid, { text: `🌐 Online: ${uptimeStr}` })

  } catch (err) {
    console.error('🔥 ERROR di runtimePlugin:', err)
  }
}