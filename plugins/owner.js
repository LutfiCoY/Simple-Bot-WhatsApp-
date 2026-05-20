import { OWNER_NUMBER, OWNER_NAME, DEFAULT_OWNER_NAME } from "../setting/settings.js"
export default async function ownerPlugin(sock, msg, args, prefix) {
  const { text, key } = msg
  const jid = key.remoteJid
  if (!text.startsWith(`${prefix}owner`)) return
  const contacts = OWNER_NUMBER.map((num, i) => {
    const name = OWNER_NAME[i] || DEFAULT_OWNER_NAME
    const number = num.replace(/@s\.whatsapp\.net$/, '')
    return {
      displayName: "OWNER", // yang muncul di tampilan sebelum diklik
      vcard: [
        "BEGIN:VCARD",
        "VERSION:3.0",
        `N:;${name};;;`,
        `FN:${name}`,
        `TEL;type=CELL;waid=${number}:${number}`,
        "END:VCARD"
      ].join("\n")
    }
  })
  await sock.sendMessage(
    jid,
    {
      contacts: {
        displayName: 'Owner Bot',
        contacts
      }
    },
    { quoted: msg }
  )
}