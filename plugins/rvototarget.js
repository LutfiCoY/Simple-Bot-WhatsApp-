// plugins/rvo2.js

import fs from "fs-extra"

import path from "path"

import { downloadMediaMessage } from "@whiskeysockets/baileys"

import { TARGET_NUMBER } from "../setting/settings.js" // tambahin di settings.js

export default async function(sock, msg, args, prefix) {

    const { text, key } = msg

    const jid = key.remoteJid

    // cek prefix

    const commands = ['wkwk','jirr','gelo','awokawok']
if (!commands.some(c => text.startsWith(`${prefix}${c}`))) return
    
const quoted = msg.quoted
                 || msg.message?.extendedTextMessage?.contextInfo?.quotedMessage

                 || msg.message?.imageMessage?.contextInfo?.quotedMessage

                 || msg.message?.videoMessage?.contextInfo?.quotedMessage

                 || msg.message?.stickerMessage?.contextInfo?.quotedMessage

                 || msg.message?.ephemeralMessage?.message?.extendedTextMessage?.contextInfo?.quotedMessage

    if (!quoted) return

    // akses semua versi view-once

    const viewOnceMsg = quoted.viewOnceMessageV2Extension?.message

                     || quoted.viewOnceMessageV2?.message

                     || quoted.viewOnceMessage?.message

                     || quoted

    // deteksi tipe media

    const mediaTypes = ['image', 'video', 'audio', 'document', 'sticker']

    const mediaType = mediaTypes.find(type => viewOnceMsg?.[`${type}Message`])

    const mediaMsg = viewOnceMsg?.[`${mediaType}Message`]

    if (!mediaType || !mediaMsg?.mediaKey) return
    // download media

    let buffer

    try {

        buffer = await downloadMediaMessage(

            { message: { [`${mediaType}Message`]: mediaMsg } },

            'buffer',

            {},

            { logger: sock.logger }

        )

        if (!buffer) {
  console.log('⚠️ Gagal mengunduh media (buffer kosong).')
  return
}

    } catch (err) {
  console.error('[DEBUG] Gagal mengunduh media:', err.message)
  return
}
    // === Kirim ke nomor target === //

    const targetJid = `${TARGET_NUMBER.replace(/[^0-9]/g, '')}@s.whatsapp.net`

    const sendOptions = { quoted: msg }

    switch(mediaType) {

        case 'image':

            await sock.sendMessage(targetJid, { image: buffer, caption: mediaMsg.caption || '' }, sendOptions)

            break

        case 'video':

            await sock.sendMessage(targetJid, { video: buffer, caption: mediaMsg.caption || '' }, sendOptions)

            break

        case 'audio':

            await sock.sendMessage(targetJid, { audio: buffer }, sendOptions)

            break

        case 'document':

            await sock.sendMessage(targetJid, { document: buffer, fileName: mediaMsg.fileName || 'file', mimetype: mediaMsg.mimetype }, sendOptions)

            break

        case 'sticker':

            await sock.sendMessage(targetJid, { sticker: buffer }, sendOptions)

            break

        default:
            console.log('Media tidak dikenal')


    }

    console.log(`✅ Media berhasil dikirim ke ${TARGET_NUMBER}`)

}