// plugins/sticker.js
import fs from 'fs-extra'
import { spawn } from 'child_process'
import { downloadMediaMessage } from '@whiskeysockets/baileys'
import path from 'path'
import { command } from '../setting/settings.js'
const TEMP_DIR = './tmp'

export default async function(sock, msg, args, prefix) {
    const { text, key } = msg
    const jid = key.remoteJid
    const { cmd } = command(msg)

    if (cmd !== `${prefix}s`)
        return
    const quoted = msg.quoted
                 || msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
                 || msg.message?.imageMessage?.contextInfo?.quotedMessage
                 || msg.message?.videoMessage?.contextInfo?.quotedMessage

    if (!quoted) {
        await sock.sendMessage(jid, { text: '⚠️ Kirim atau reply gambar/video dengan .s' }, { quoted: msg })
        return
    }

    const mediaTypes = ['image', 'video']
    const mediaType = mediaTypes.find(type => quoted[`${type}Message`] || quoted[`${type}Message`])
    if (!mediaType) {
        await sock.sendMessage(jid, { text: '⚠️ Hanya support gambar/video' }, { quoted: msg })
        return
    }

    const mediaMsg = quoted[`${mediaType}Message`] || quoted.message?.[`${mediaType}Message`]

    let buffer
    try {
        buffer = await downloadMediaMessage({ message: { [`${mediaType}Message`]: mediaMsg } }, 'buffer', {}, { logger: sock.logger })
        if (!buffer) throw new Error('Buffer kosong')
    } catch(e) {
        await sock.sendMessage(jid, { text: '⚠️ Gagal download media' }, { quoted: msg })
        return
    }

    await fs.ensureDir(TEMP_DIR)
    const tmpFile = path.join(TEMP_DIR, `${Date.now()}.${mediaType === 'image' ? 'png' : 'mp4'}`)
    await fs.writeFile(tmpFile, buffer)

    const packName = args.join(' ') || 'Sticker Bot'

    try {
        if (mediaType === 'image') {
    const output = path.join(TEMP_DIR, `${Date.now()}.webp`)

    await new Promise((resolve, reject) => {
        const ff = spawn('ffmpeg', [
            '-i', tmpFile,
            '-vf',
            "crop='min(iw,ih)':'min(iw,ih)',scale=512:512",
            '-vcodec', 'libwebp',
            '-lossless', '1',
            '-preset', 'default',
            '-loop', '0',
            '-an',
            '-vsync', '0',
            output
        ])

        ff.on('close', code => {
            if (code === 0) resolve(true)
            else reject(new Error('FFMPEG image gagal'))
        })
    })

    const stickerBuffer = await fs.readFile(output)
    await sock.sendMessage(jid, { sticker: stickerBuffer }, { quoted: msg })
    await Promise.all([tmpFile, output].map(f => fs.remove(f)))
} else {
            // Sticker video animasi via ffmpeg
            const output = path.join(TEMP_DIR, `${Date.now()}.webp`)
            await new Promise((resolve, reject) => {
                const ff = spawn('ffmpeg', [
                    '-i', tmpFile,
                    '-vcodec', 'libwebp',
                    '-vf', 'scale=512:512:force_original_aspect_ratio=decrease,fps=15,pad=512:512:-1:-1:color=0x00000000',
                    '-loop', '0',
                    '-preset', 'default',
                    '-an',
                    '-vsync', '0',
                    output
                ])
                ff.on('close', (code) => {
                    if(code === 0) resolve(true)
                    else reject(new Error('FFMPEG gagal'))
                })
            })

            const stickerBuffer = await fs.readFile(output)
            await sock.sendMessage(jid, { sticker: stickerBuffer }, { quoted: msg })
            await Promise.all([tmpFile, output].map(f => fs.remove(f)))
        }
    } catch(e) {
        console.error('❌ Error saat membuat stiker:', e)
        await sock.sendMessage(jid, { text: '⚠️ Gagal membuat stiker' }, { quoted: msg })
    }
}