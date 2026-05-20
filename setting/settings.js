import fs from 'fs'
import path from 'path'

// Path config

const configPath = path.join(process.cwd(), 'setting', 'config.json')

// ========== SAFE READ CONFIG ==========

function readConfigSafe() {
  try {
    const raw = fs.readFileSync(configPath, 'utf-8')
    if (!raw.trim()) throw new Error("Config kosong")
    return JSON.parse(raw)
  } catch (e) {
    console.error("❌ config.json rusak. Memulihkan...")
    const fallback = {
      owner: "",
      ownerLID: "",
      prefix: ".",
      mode: "public",
      target: ""
    }
    fs.writeFileSync(configPath, JSON.stringify(fallback, null, 2))
    return fallback
  }
}
export let config = readConfigSafe()

// ========== SAFE WRITE CONFIG ==========

export function saveConfig() {
  try {
    const tmp = configPath + ".tmp"
    // Tulis ke file sementara dulu
    fs.writeFileSync(tmp, JSON.stringify(config, null, 2))
    // Replace file utama
    fs.renameSync(tmp, configPath)
  } catch (err) {
    console.error("❌ Gagal menyimpan config:", err)
  }
}

// ========== comand ==========

export function command (msg) {
  const text = msg.text || ''
  const args = text.trim().split(/\s+/)
  const cmd = args[0] || ''
  return { text, args, cmd }
}

// ========== NORMALIZE ==========

export function normalizeJid(jid) {

  if (!jid) return ''

  return jid

    .replace(/@s\.whatsapp\.net$/,'')

    .replace(/@lid$/,'')

    .replace(/\D/g,'')

}

// ========== OWNER ==========

export const OWNER_NAME = [

  'NOIRD',

  'LutpiW'

]

export const DEFAULT_OWNER_NAME = 'OWNER'

export let OWNER_NUMBER = config.owner.split(',').map(o => normalizeJid(o))

export let ownerLID = config.ownerLID.split(',').map(l => normalizeJid(l))

export function isOwner(sender) {

  return OWNER_NUMBER.includes(normalizeJid(sender))

}

export function isOwnerLid(sender) {

  return ownerLID.includes(normalizeJid(sender))

}

// ========== PREFIX & MODE ==========
export let SENDER_DELAY = Number(config.senderDelay) || 0
export let PREFIX = config.prefix || '.'
export let BOT_MODE = config.mode || 'public'
export let TARGET_NUMBER = config.target || ''
export let BOT_NUMBER = ''
export function setBotMode(mode) {
  if (mode === 'self' || mode === 'public') {
    BOT_MODE = mode
    config.mode = mode
    saveConfig()
    return true
  }
  return false
}
export function setPrefix(p) {
  PREFIX = p
  config.prefix = p
  saveConfig()
}
export function setBotNumber(num) {
  BOT_NUMBER = normalizeJid(num)
}

// ========== UNIVERSAL REPLY ==========

export const REPLIES = {

  OwnerMsg: '❌ Fitur ini khusus untuk Owner.',

  AdminMsg: '⚠️ Fitur ini cuma bisa dipakai Admin grup.',

  BotAdmin: '🤖 Bot harus jadi Admin dulu.',

  Err: '⚡ Terjadi kesalahan!',

  onlyGroup: '👥 Grup only!',

  onlyPrivate: '💬 Private only!',

  success: '✅ Berhasil!',

  fail: '❌ Gagal!',

}

export async function sendReply(sock, m, key) {
  if (!m) return
  const text = REPLIES[key] || key
  return await sock.sendMessage(m.key.remoteJid, { text }, { quoted: m })
}
// ========== WATCH CONFIG (ANTI CORRUPT) ==========

fs.watchFile(configPath, () => {

  try {
    const fresh = readConfigSafe()
    PREFIX = fresh.prefix
    BOT_MODE = fresh.mode
    OWNER_NUMBER = fresh.owner.split(',').map(o => normalizeJid(o))
    ownerLID = fresh.ownerLID.split(',').map(l => normalizeJid(l))
    SENDER_DELAY = Number(fresh.senderDelay) || 0
    config = fresh
    console.log(`[CONFIG] Reloaded OK. PREFIX=${PREFIX}, MODE=${BOT_MODE}`)

  } catch (err) {

    console.error("[CONFIG] Gagal reload:", err)

  }

})