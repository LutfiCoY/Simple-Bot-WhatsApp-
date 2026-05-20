import { BOT_MODE, setBotMode, isOwner, isOwnerLid, normalizeJid, sendReply } from '../setting/settings.js'

export default async function modePlugin(sock, m, args, prefix) {
try {
// Validasi pesan
if (!m || !m.text) return

// Deteksi perintah mode  
if (!m.text.startsWith(`${prefix}mode`)) return

const sender = m.key.participant || m.key.remoteJid
const normalizedSender = normalizeJid(sender)
if (!isOwner(normalizedSender) && !isOwnerLid(normalizedSender)) {
    await sendReply(sock, m, 'isOwner')
    return
}

// Ambil argumen (self/public)  
const parts = m.text.trim().split(/\s+/)  
const newMode = parts[1]?.toLowerCase()  

if (!newMode) {  
  await sock.sendMessage(m.key.remoteJid,   
    { text: `🔁 Mode saat ini: *${BOT_MODE.toUpperCase()}*` },   
    { quoted: m }  
  )  
  return  
}  

// Ubah mode  
const success = setBotMode(newMode)  
if (success) {  
  await sock.sendMessage(m.key.remoteJid,   
    { text: `✅ Mode berhasil diubah ke *${newMode.toUpperCase()}*` },   
    { quoted: m }  
  )  
} else {  
  await sock.sendMessage(m.key.remoteJid,   
    { text: '❌ Mode tidak valid. Gunakan `.mode self` atau `.mode public`' },   
    { quoted: m }  
  )  
}

} catch (err) {
console.error('🔥 ERROR di modePlugin:', err)
}
}