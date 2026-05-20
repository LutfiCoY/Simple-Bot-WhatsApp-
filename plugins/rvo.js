// plugins/rvo.js
import fs from "fs-extra"
import path from "path"
import { downloadMediaMessage } from "@whiskeysockets/baileys"
export default async function(sock, msg, args, prefix) {
    const { text, key } = msg
    const jid = key.remoteJid
    // cek prefix
    if (!text.startsWith(`${prefix}rvo`) && !text.startsWith(`${prefix}readviewonce`)) return
    // ambil quoted message modern v7
    const quoted = msg.quoted
                 || msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
                 || msg.message?.imageMessage?.contextInfo?.quotedMessage
                 || msg.message?.videoMessage?.contextInfo?.quotedMessage
                 || msg.message?.stickerMessage?.contextInfo?.quotedMessage
                 || msg.message?.ephemeralMessage?.message?.extendedTextMessage?.contextInfo?.quotedMessage
    if (!quoted) {
        return sock.sendMessage(jid, { text: `Reply view once message\nExample: ${prefix}rvo` }, { quoted: msg })
    }
    // akses semua versi view-once
    const viewOnceMsg = quoted.viewOnceMessageV2Extension?.message
                     || quoted.viewOnceMessageV2?.message
                     || quoted.viewOnceMessage?.message
                     || quoted
    // deteksi tipe media
    const mediaTypes = ['image', 'video', 'audio', 'document', 'sticker']
    const mediaType = mediaTypes.find(type => viewOnceMsg?.[`${type}Message`])
    const mediaMsg = viewOnceMsg?.[`${mediaType}Message`]
    if (!mediaType || !mediaMsg?.mediaKey) {
        return sock.sendMessage(jid, { text: 'Media tidak didukung atau sudah dibuka.' }, { quoted: msg })
    }
    // download media
    let buffer
    try {
        buffer = await downloadMediaMessage(
            { message: { [`${mediaType}Message`]: mediaMsg } },
            'buffer',
            {},
            { logger: sock.logger }
        )
        if (!buffer) throw new Error('Gagal mengunduh media.')
    } catch (err) {
        return sock.sendMessage(jid, { text: `❌ ${err.message}` }, { quoted: msg })
    }
    // kirim ulang media
    const sendOptions = { quoted: msg }
    switch(mediaType) {
        case 'image':
            await sock.sendMessage(jid, { image: buffer, caption: mediaMsg.caption || '' }, sendOptions)
            break
        case 'video':
            await sock.sendMessage(jid, { video: buffer, caption: mediaMsg.caption || '' }, sendOptions)
            break
        case 'audio':
            await sock.sendMessage(jid, { audio: buffer }, sendOptions)
            break
        case 'document':
            await sock.sendMessage(jid, { document: buffer, fileName: mediaMsg.fileName || 'file', mimetype: mediaMsg.mimetype }, sendOptions)
            break
        case 'sticker':
            await sock.sendMessage(jid, { sticker: buffer }, sendOptions)
            break
        default:
            await sock.sendMessage(jid, { text: 'Media tidak dikenal.' }, sendOptions)
    }
}