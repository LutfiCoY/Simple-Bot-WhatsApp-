// plugins/setdelay.js
import fs from "fs"
import path from "path"
import { isOwner, isOwnerLid, normalizeJid, sendReply } from "../setting/settings.js"

const configPath = path.join(process.cwd(), 'setting/config.json')

function saveConfig(config) {
  try {
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2))
    return true
  } catch (err) {
    console.error('❌ Gagal simpan config:', err)
    return false
  }
}

export default async function setDelayPlugin(sock, msg, args, PREFIX) {
  try {
    const sender = msg.key.participant || msg.key.remoteJid
    const targetJid = msg.isGroup ? msg.key.remoteJid : sender

    // cek command & args
    if (!msg.text.startsWith(PREFIX + "sd") && !msg.text.startsWith(PREFIX + "setdelay")) return
    // === ONLY OWNER ===
    const normalizedSender = normalizeJid(sender)
    if (!isOwner(normalizedSender) && !isOwnerLid(normalizedSender)) {
      await sendReply(sock, msg, "⚠️ Hanya owner yang bisa menggunakan command ini!")
      return
    }
    if (!args[1] || isNaN(args[1])) {
      await sock.sendMessage(targetJid, {
        text: `❌ Format salah.\nContoh: ${PREFIX}sd 2000 (ms)`
      }, { quoted: msg })
      return
    }

    const newDelay = parseInt(args[1])

    // load config
    const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'))
    config.SENDER_DELAY = newDelay
    const saved = saveConfig(config)
    if (!saved) {
      await sock.sendMessage(targetJid, { text: '❌ Gagal menyimpan delay baru!' }, { quoted: msg })
      return
    }

    // update global runtime biar langsung kena
    if (global) global.SENDER_DELAY = newDelay

    await sock.sendMessage(targetJid, { text: `✅ Delay berhasil diubah menjadi ${newDelay}ms` }, { quoted: msg })

  } catch (err) {
    console.error("🔥 ERROR setdelay plugin:", err)
    await sock.sendMessage(msg.key.remoteJid, {
      text: '⚠️ Terjadi kesalahan saat mengubah delay.'
    }, { quoted: msg })
  }
}