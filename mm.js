//=========================//
//  NOIRD BOT by LutpiW  //
//=========================//

import makeWASocket, {
    useMultiFileAuthState,
    makeCacheableSignalKeyStore,
    fetchLatestBaileysVersion,
    Browsers,
    jidDecode
} from "@whiskeysockets/baileys"
import fs from "fs-extra"
import path from "path"
import Pino from "pino"
import readline from "readline"
import { fileURLToPath } from "url"
import { setBotNumber, BOT_MODE, isOwner, BOT_NUMBER, PREFIX, isOwnerLid, SENDER_DELAY } from './setting/settings.js'
import chalk from 'chalk'
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const SESSION_DIR = './session'

// ------------------ UTIL ------------------ //

export const startTime = Date.now()
export function formatUptime(ms) {
  let s = Math.floor(ms / 1000)
  const d = Math.floor(s / 86400)
  s %= 86400
  const h = Math.floor(s / 3600)
  s %= 3600
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${d ? d + "d " : ""}${h}h ${m}m ${sec}s`
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
if (!global.senderDelay) global.senderDelay = {} // global delay per user

function normalizeJid(jid) {
  if (!jid) return ''
  const decoded = jidDecode(jid)
  if (decoded?.user) return decoded.user + '@s.whatsapp.net'
  return jid.replace(/:.*$/, '').replace('@lid', '@s.whatsapp.net')
}

// ------------------ PLUGIN CACHE ------------------ //

let PLUGINS = []
function loadPlugins() {
  const dir = path.join(__dirname, "plugins")
  const files = fs.readdirSync(dir).filter(f => f.endsWith(".js"))
  PLUGINS = files.map(f => ({
    file: f,
    path: `file://${path.join(dir, f)}`
  }))
  console.log(`✅ Loaded ${PLUGINS.length} plugins`)
}

// ------------------ LID RESOLVER ------------------ //

async function resolveLidToPn(sock, jid) {
  try {
    if (!jid?.endsWith('@lid')) return jid
    const mapping = sock?.signalRepository?.lidMapping
    if (!mapping) return normalizeJid(jid)
    const cache = mapping.mappingCache || {}
    const found = Object.entries(cache).find(([pn, lid]) => lid === jid)
    if (found) return found[0]
    if (typeof mapping.lidToPnFunc === 'function') {
      const pn = await mapping.lidToPnFunc(jid)
      if (pn) return pn
    }
    return normalizeJid(jid)
  } catch {
    return normalizeJid(jid)
  }
}

// ------------------ START BOT ------------------ //

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR)
  const { version } = await fetchLatestBaileysVersion()
  const sock = makeWASocket({
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, Pino({ level: "silent" }))
    },
    logger: Pino({ level: "silent" }),
    printQRInTerminal: false,
    browser: Browsers.ubuntu("Chrome"),
    syncFullHistory: true,
    version,
  })
  if (!sock.authState.creds.registered) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
    rl.question("📲 Masukkan nomor WhatsApp kamu: ", async n => {
      try {
        const code = await sock.requestPairingCode(n.trim())
        console.log("🔢 Pairing Code:", code)
      } finally { rl.close() }
    })
  }
  sock.ev.on("creds.update", saveCreds)
  sock.ev.on("connection.update", async ({ connection, lastDisconnect }) => {
    if (connection === "open") {
      console.log("✅ Terhubung ke WhatsApp!")
      await new Promise(r => setTimeout(r, 2000))
      loadPlugins()
    } else if (connection === "close") {
      const reason = lastDisconnect?.error?.output?.statusCode
      if (reason === 401) console.log("❌ Session invalid, hapus folder session dan login ulang!")
      else {
        console.log("⚠️ Connection lost, reconnecting...")
        startBot()
      }
    }
  })

  // ------------------ MESSAGE HANDLER ------------------ //

  sock.ev.on("messages.upsert", async ({ messages }) => {
    try {
      const msg = messages[0]
      if (!msg.message) return
      const jid = msg.key.remoteJid
      const mtype = Object.keys(msg.message)[0]
      if (
        mtype === 'protocolMessage' ||
        mtype === 'reactionMessage' ||
        mtype === 'senderKeyDistributionMessage' ||
        jid === 'status@broadcast' ||
        jid.includes('broadcast') ||
        jid.endsWith('@newsletter')
      ) return
        
      // ambil teks
        
      let text = ""
      if (mtype === 'conversation') text = msg.message.conversation
      if (mtype === 'extendedTextMessage') text = msg.message.extendedTextMessage?.text
      if (mtype === 'imageMessage') text = msg.message.imageMessage.caption
      if (mtype === 'videoMessage') text = msg.message.videoMessage.caption
      msg.text = (text || "").trim()
      msg.isGroup = jid.endsWith("@g.us")
      msg.sender = normalizeJid(msg.key.participant || jid)
      console.log( 'SENDER_DELAY:', SENDER_DELAY)
        
      // ========================= LOG PESAN MASUK ========================= //

      function getMessageType(msg) {
        const t = Object.keys(msg.message)[0]
        switch (t) {
          case 'conversation': return 'text'
          case 'extendedTextMessage': return 'text'
          case 'imageMessage': return 'image'
          case 'videoMessage': return 'video'
          case 'stickerMessage': return 'sticker'
          case 'audioMessage': return 'audio'
          default: return t
        }
      }

      const sender = msg.key.participant || jid
      const senderId = normalizeJid(sender)
      const type = getMessageType(msg)
      const messageText = msg.text || "<kosong>"
      if (msg.isGroup) {
        console.log(
          chalk.red('[GROUP]')
          + chalk.yellow(` ${jid} `)
          + chalk.green(`[sender: ${senderId}] `)
          + chalk.blue(`[type: ${type}] `)
          + chalk.magenta(`[msg: ${messageText}]`)
        )
      } else {
        console.log(
          chalk.white('[PRIVATE]')
          + chalk.green(` ${senderId} `)
          + chalk.red(`[type: ${type}] `)
          + chalk.magenta(`[msg: ${messageText}]`)
        )
      }

      // FILTER MODE SELF

      const realSender = await resolveLidToPn(sock, msg.sender)
      if (BOT_MODE === 'self' && !isOwner(realSender) && !isOwnerLid(realSender) && realSender !== BOT_NUMBER) {
        return
      }

      // ========================= GLOBAL SENDER DELAY ========================= //
if (global.senderDelay[senderId]) return   // skip command kalau delay masih aktif
global.senderDelay[senderId] = true        // set delay aktif untuk sender ini

// ------------------ CALL PLUGINS ------------------ //
for (const p of PLUGINS) {
    const plugin = await import(p.path + "?u=" + Date.now())
    if (typeof plugin.default === "function") {
        await plugin.default(sock, msg, msg.text.split(" "), PREFIX)
    }
}

// jalankan delay untuk nge-reset sender secara asynchronous
sleep(SENDER_DELAY).then(() => {
    global.senderDelay[senderId] = false
})
    } catch (e) {
      console.error("❌ Error di handler:", e)
    }
  })
}

startBot().catch(e => console.error("❌ Fatal Error:", e))