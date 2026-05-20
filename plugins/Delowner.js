// plugins/delownernum.js

import fs from 'fs'

import path from 'path'

import { isOwner, isOwnerLid, normalizeJid, sendReply } from '../setting/settings.js'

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

export default async function delOwnerNumPlugin(sock, msg, args, prefix) {

  try {

    const sender = msg.key.participant || msg.key.remoteJid

    const targetJid = msg.isGroup ? msg.key.remoteJid : sender

    // Cek command

    if (!msg.text.startsWith(prefix + 'delowner')) return
const normalizedSender = normalizeJid(sender)
if (!isOwner(normalizedSender) && !isOwnerLid(normalizedSender)) {
    await sendReply(sock, msg, 'isOwner')
    return
}
      
    const raw = args[1]

    if (!raw) {

      await sock.sendMessage(targetJid, { 

        text: `⚠️ Format salah.\nContoh: ${prefix}delownernum 6281234567890` 

      }, { quoted: msg })

      return

    }

    const removeOwner = raw.trim()

    // Load config

    const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'))

    let list = config.owner?.split(',').map(v => v.trim()).filter(v => v) || []

    if (!list.includes(removeOwner)) {

      await sock.sendMessage(targetJid, { 

        text: `⚠️ Nomor tidak ditemukan.` 

      }, { quoted: msg })

      return

    }

    // Hapus & simpan

    list = list.filter(v => v !== removeOwner)

    config.owner = list.join(',')

    const saved = saveConfig(config)

    if (!saved) {

      await sock.sendMessage(targetJid, { text: '❌ Gagal menyimpan data owner!' }, { quoted: msg })

      return

    }

    await sock.sendMessage(targetJid, { text: `✅ Nomor berhasil dihapus: ${removeOwner}` }, { quoted: msg })

  } catch (err) {

    console.error('🔥 ERROR delownernum:', err)

    await sock.sendMessage(msg.key.remoteJid, { 

      text: '⚠️ Terjadi kesalahan saat menghapus owner number.' 

    }, { quoted: msg })

  }

}