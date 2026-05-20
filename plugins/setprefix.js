import fs from 'fs'
import path from 'path'
import { PREFIX as currentPrefix, setPrefix, BOT_MODE, OWNER_NUMBER, isOwnerLid, BOT_NUMBER, isOwner, sendReply,  normalizeJid} from '../setting/settings.js'
const configPath = path.join(process.cwd(), 'setting', 'config.json')
export default async function setPrefixPlugin(sock, msg, args) {
    const jid = msg.key?.remoteJid || msg.sender
    const body = msg.body 
          || msg.message?.conversation 
          || msg.message?.extendedTextMessage?.text 
          || ''

    const sender = msg.key.participant || msg.key.remoteJid
    // === Baca config ===
    let config
    try {
        config = JSON.parse(fs.readFileSync(configPath, 'utf-8'))
    } catch (err) {
        console.error('[DEBUG] Gagal baca config.json:', err)
        return
    }

    const prefix = config.prefix || currentPrefix
    if (!body.startsWith(prefix + 'setprefix')) return

    // === Cek owner ===
    const normalizedSender = normalizeJid(sender)
if (!isOwner(normalizedSender) && !isOwnerLid(normalizedSender)) {
    await sendReply(sock, msg, 'isOwner')
    return
}

    const parts = body.trim().split(/\s+/)
    const newPrefix = parts[1]
    if (!newPrefix) {
        return await sock.sendMessage(jid, { text: '⚠️ Masukkan prefix baru!\n\nContoh: *.setprefix !*' })
    }

    // === Update prefix ===
    try {
        config.prefix = newPrefix
        fs.writeFileSync(configPath, JSON.stringify(config, null, 2))
        setPrefix(newPrefix)
        console.log(`[PREFIX] Diubah jadi: ${newPrefix}`)
    } catch (err) {
        console.error('[DEBUG] Gagal update prefix:', err)
        return
    }

    await sock.sendMessage(jid, { text: `✅ Prefix berhasil diganti jadi *${newPrefix}*` })
}