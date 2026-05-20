// plugins/did.js

import fs from 'fs'

import path from 'path'

import { isOwner, isOwnerLid, sendReply, normalizeJid } from '../setting/settings.js'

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

export default async function deleteLidPlugin(sock, msg, args, prefix) {

  try {

    const sender = msg.key.participant || msg.key.remoteJid

    // CEK COMMAND

    if (!msg.text.startsWith(prefix + 'did')) return
const normalizedSender = normalizeJid(sender)
if (!isOwner(normalizedSender) && !isOwnerLid(normalizedSender)) {
    await sendReply(sock, msg, 'isOwner')
    return
}
    // AMBIL NOMOR

    const raw = args[1]

    if (!raw) {

      await sock.sendMessage(msg.key.remoteJid, {
        text: `⚠️ Format salah.\nContoh: ${prefix}did 1234567890`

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

    // CEK ADA / TIDAK

    if (!list.includes(finalValue)) {

      await sock.sendMessage(msg.key.remoteJid, {

        text: `⚠️ Nomor tidak ditemukan di daftar LID.`

      }, { quoted: msg })

      return

    }

    // HAPUS & SIMPAN

    list = list.filter(v => v !== finalValue)

    config.ownerLID = list.join(',')

    const saved = saveConfig(config)

    if (!saved) {

      await sock.sendMessage(msg.key.remoteJid, { text: '❌ Gagal menghapus data LID!' }, { quoted: msg })

      return

    }

    // BALAS SUKSES

    await sock.sendMessage(msg.key.remoteJid, {

      text: `✅ Nomor berhasil dihapus: ${finalValue}`

    }, { quoted: msg })

  } catch (err) {

    console.error('🔥 ERROR did:', err)

    await sock.sendMessage(msg.key.remoteJid, { text: '❌ Terjadi kesalahan saat menghapus LID.' }, { quoted: msg })

  }

}