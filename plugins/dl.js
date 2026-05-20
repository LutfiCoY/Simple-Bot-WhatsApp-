import fs from 'fs-extra'
import path from 'path'
import { spawn } from 'child_process'

const TEMP_DIR = './tmp'
const MAX_SIZE = 50 * 1024 * 1024 // 50MB

// ================= HELPER =================
function getUrl(text) {
    const match = text.match(/https?:\/\/\S+/)
    return match ? match[0] : null
}

function detectPlatform(url) {
    if (/instagram\.com/.test(url)) return 'Instagram'
    if (/facebook\.com|fb\.watch/.test(url)) return 'Facebook'
    if (/tiktok\.com|vt\.tiktok\.com|vm\.tiktok\.com/.test(url)) return 'TikTok'
    return null
}

function checkFileSize(url) {
    return new Promise(resolve => {
        let out = ''
        const yt = spawn('yt-dlp', ['--print', 'filesize_approx', url])
        yt.stdout.on('data', d => out += d.toString())
        yt.on('close', () => {
            const size = parseInt(out.trim())
            resolve(isNaN(size) ? null : size)
        })
    })
}

function download(url, output) {
    return new Promise((resolve, reject) => {
        const yt = spawn('yt-dlp', [
            '-f', 'mp4',
            '-o', output,
            url
        ])
        yt.on('close', code => code === 0 ? resolve(true) : reject())
    })
}

// ================= MAIN =================
export default async function(sock, msg, args, prefix) {
    const { text = '', key } = msg
    const jid = key.remoteJid

    // 🔐 GATE PALING AWAL (WAJIB)
    if (
        !text.startsWith(`${prefix}dl`) &&
        !text.startsWith(`${prefix}ig`) &&
        !text.startsWith(`${prefix}fb`) &&
        !text.startsWith(`${prefix}tt`)
    ) return
    
    const url = getUrl(text)
    if (!url) {
        return sock.sendMessage(jid, {
            text: `⚠️ Contoh:
${prefix}dl https://www.instagram.com/reel/xxxx
_support ig,fb,tt download_`
        }, { quoted: msg })
    }
    
    const processMsg = await sock.sendMessage(jid, {
    text: '⏳ Process...'
}, { quoted: msg })



    const platform = detectPlatform(url)
    if (!platform) {
        return sock.sendMessage(jid, {
            text: '⚠️ Platform tidak didukung (IG / FB saja)'
        }, { quoted: msg })
    }

    await fs.ensureDir(TEMP_DIR)

    // 🔍 CEK SIZE SEBELUM DOWNLOAD
    const size = await checkFileSize(url)
    if (size && size > MAX_SIZE) {
        const mb = (size / 1024 / 1024).toFixed(1)
        return sock.sendMessage(jid, {
            text: `⚠️ Video ${mb}MB\nMelebihi batas 50MB`
        }, { quoted: msg })
    }

    const output = path.join(TEMP_DIR, `${Date.now()}.mp4`)

    try {
        //2️⃣ edit pesan jadi downloading
await sock.sendMessage(jid, {
    text: `⏳ Downloading ${platform}...`,
    edit: processMsg.key
})
        await download(url, output)

        // SAFETY CHECK SETELAH DOWNLOAD
        const stat = await fs.stat(output)
        if (stat.size > MAX_SIZE) {
            await fs.remove(output)
            return sock.sendMessage(jid, {
                text: '⚠️ Video melebihi 50MB setelah download'
            }, { quoted: msg })
        }

        await sock.sendMessage(jid, {
            video: fs.readFileSync(output),
            caption: `📥 ${platform}`
        }, { quoted: msg })

    } catch (e) {
        console.error(e)
        await sock.sendMessage(jid, {
            text: `❌ Gagal download ${platform}`
        }, { quoted: msg })
    } finally {
        if (await fs.pathExists(output)) await fs.remove(output)
    }
}