// plugins/addownernum.js
import fs from 'fs'
import path from 'path'
import { isOwner, isOwnerLid, normalizeJid,  sendReply } from '../setting/settings.js'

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

export default async function addOwnerNumPlugin(sock, msg, args, prefix) {
  try {
    const sender = msg.key.participant || msg.key.remoteJid
    const targetJid = msg.isGroup ? msg.key.remoteJid : sender

    // Cek command
    if (!msg.text.startsWith(prefix + 'addowner')) return
      const normalizedSender = normalizeJid(sender)
if (!isOwner(normalizedSender) && !isOwnerLid(normalizedSender)) {
    await sendReply(sock, msg, 'isOwner')
    return
}

    const raw = args[1]
    if (!raw) {
      await sock.sendMessage(targetJid, { 
        text: `⚠️ Format salah.\nContoh: ${prefix}addownernum 6281234567890` 
      }, { quoted: msg })
      return
    }

    const newOwner = raw.trim()

    // Load config
    const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'))
    let list = config.owner?.split(',').map(v => v.trim()).filter(v => v) || []

    if (list.includes(newOwner)) {
      await sock.sendMessage(targetJid, { 
        text: `⚠️ Nomor sudah terdaftar.` 
      }, { quoted: msg })
      return
    }

    // Tambah & simpan
    list.push(newOwner)
    config.owner = list.join(',')
    const saved = saveConfig(config)
    if (!saved) {
      await sock.sendMessage(targetJid, { text: '❌ Gagal menyimpan data owner!' }, { quoted: msg })
      return
    }

    await sock.sendMessage(targetJid, { text: `✅ Nomor berhasil ditambahkan: ${newOwner}` }, { quoted: msg })

  } catch (err) {
    console.error('🔥 ERROR addownernum:', err)
    await sock.sendMessage(msg.key.remoteJid, { 
      text: '⚠️ Terjadi kesalahan saat menambahkan owner number.' 
    }, { quoted: msg })
  }
}