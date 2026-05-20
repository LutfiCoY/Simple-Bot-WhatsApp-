import { BOT_MODE, BOT_NUMBER, OWNER_NUMBER } from '../setting/settings.js'

export default async function (sock, msg, args, prefix) {
    const { text, key } = msg
    const sender = msg.key.participant || msg.key.remoteJid
    // ==== CEK PREFIX ====
    if (!text.startsWith(`${prefix}ping`)) return

    // ==== HITUNG LATENSI ====
    const start = Date.now()
    const jid = key.remoteJid
    const end = Date.now()
    const delay = end - start

    // ==== KIRIM BALASAN ====
    await sock.sendMessage(
        jid,
        { text: `🏓 Pong!\n⚡ Respon: ${delay} ms` },
        { quoted: msg } // posisi wajib di argumen ke-3
    )
}