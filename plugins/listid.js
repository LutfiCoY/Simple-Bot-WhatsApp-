// plugins/listid.js

import fs from 'fs'

import path from 'path'

import { isOwner, isOwnerLid, sendReply, REPLIES, normalizeJid } from '../setting/settings.js'

const configPath = path.join(process.cwd(), 'setting/config.json')

export default async function listIdPlugin(sock, msg, args, prefix) {

  try {

    const text = msg.text || ''
    const sender = msg.key.participant || msg.key.remoteJid


    // CEK COMMAND
    if (!text.startsWith(prefix + 'listid')) return  // <---- tambahin ini
    // Load config
    const normalizedSender = normalizeJid(sender)
if (!isOwner(normalizedSender) && !isOwnerLid(normalizedSender)) {
    await sendReply(sock, msg, 'isOwner')
    return
}
    
    const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'))

    // Ambil list LID

    const lids = config.ownerLID

      ? config.ownerLID.split(',').map(l => l.trim()).filter(l => l)

      : []

    if (lids.length === 0) {

      await sock.sendMessage(msg.key.remoteJid, { text: '⚠️ Tidak ada LID terdaftar!' }, { quoted: msg })

      return

    }

    // Balas daftar LID

    const listText = lids.map((l, i) => `${i + 1}. ${l}`).join('\n')

    await sock.sendMessage(msg.key.remoteJid, { text: `📋 List LID:\n${listText}` }, { quoted: msg })

  } catch (err) {

    console.error('🔥 ERROR listid:', err)

    await sock.sendMessage(msg.key.remoteJid, { text: '❌ Terjadi kesalahan saat mengambil daftar LID.' }, { quoted: msg })

  }

}