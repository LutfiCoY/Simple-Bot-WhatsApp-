import fs from 'fs'
import path from 'path'
import { isOwner, isOwnerLid, sendReply, REPLIES, normalizeJid } from '../setting/settings.js'

const configPath = path.join(process.cwd(), 'setting/config.json')

// Helper simpan config aman
function saveConfig(config) {
  try {
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2))
    return true
  } catch (err) {
    console.error('❌ Gagal simpan config:', err)
    return false
  }
}

export default async function addLidPlugin(sock, msg, args, prefix) {
  try {
    const text = msg.text || ''
    const sender = msg.key.participant || msg.key.remoteJid

    // CEK COMMAND
    if (!text.startsWith(prefix + 'addlid')) return
      
      const normalizedSender = normalizeJid(sender)
if (!isOwner(normalizedSender) && !isOwnerLid(normalizedSender)) {
    await sendReply(sock, msg, 'isOwner')
    return
}

    // AMBIL NOMOR
    const raw = args[1]
    if (!raw) {
      await sock.sendMessage(sender, {
        text: `⚠️ Format salah.\nContoh: ${prefix}addlid 1234567890`
      }, { quoted: msg })
      return
    }
    const finalValue = raw.trim()

    // LOAD CONFIG
    const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'))

    // LIST OWNER LID
    let list = []
    if (config.ownerLID && typeof config.ownerLID === 'string') {
      list = config.ownerLID.split(',').map(v => v.trim()).filter(v => v)
    }

    // CEK DUPLIKAT
    if (list.includes(finalValue)) {
      await sock.sendMessage(sender, {
        text: `⚠️ Nomor sudah terdaftar.`
      }, { quoted: msg })
      return
    }

    // TAMBAH & SIMPAN
    list.push(finalValue)
    config.ownerLID = list.join(',')
    const saved = saveConfig(config)
    if (!saved) {
      await sock.sendMessage(sender, { text: '❌ Gagal menyimpan data LID!' }, { quoted: msg })
      return
    }

    // BALAS SUKSES
    await sock.sendMessage(sender, {
      text: `✅ Nomor berhasil ditambahkan: ${finalValue}`
    }, { quoted: msg })

  } catch (err) {
    console.error('🔥 ERROR addlid:', err)
    await sock.sendMessage(msg.key.remoteJid, { text: '⚠️ Terjadi kesalahan saat menambahkan LID.' }, { quoted: msg })
  }
}