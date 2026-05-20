import { command, PREFIX, sendReply } from '../setting/settings.js'

export default async function(sock, msg) {
  const { cmd } = command(msg)

  // Hanya trigger kalau command sama dengan prefix + menu
  if (cmd !== PREFIX + 'menu') return

  // Isi menu
  const menuText = `
╭──❍「 *MENU* 」❍
│△ ${PREFIX}addlid
│△ ${PREFIX}did
│△ ${PREFIX}delowner
│△ ${PREFIX}addowner
│△ ${PREFIX}getid
│△ ${PREFIX}listid
│△ ${PREFIX}mode
│△ ${PREFIX}dl (download)
│△ ${PREFIX}add
│△ ${PREFIX}owner 
│△ ${PREFIX}run
│△ ${PREFIX}rvo
│△ ${PREFIX}rvo2
│△ ${PREFIX}s
│△ ${PREFIX}sd (set delay)
│△ ${PREFIX}setprefix
│△ ${PREFIX}ping
╰──────❍
`.trim()

  // Kirim menu, quote pesan user
  await sock.sendMessage(msg.key.remoteJid, { text: menuText }, { quoted: msg })
}