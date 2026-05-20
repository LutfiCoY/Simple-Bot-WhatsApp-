// plugins/getlid.jsg

export default async function getlidPlugin(sock, msg, args, prefix) {
  const { text, key, participant } = msg
  const jid = key.remoteJid
  if (!text.startsWith(`${prefix}getid`)) return
  try {
    // ambil ID pengirim
    const senderJid = msg.key.participant || msg.key.remoteJid
    const pureId = senderJid.replace(/@.*$/, '')
    // kirim balasan
    await sock.sendMessage(jid, { text: `🆔 ID kamu: ${pureId}` }, { quoted: msg })
  } catch (err) {
    console.error('Error getid:', err)
    await sock.sendMessage(jid, { text: '⚠️ Gagal mengambil ID!' }, { quoted: msg })
  }
}