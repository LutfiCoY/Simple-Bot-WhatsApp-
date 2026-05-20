// plugins/texttoqr.js
import QRCode from 'qrcode'

export default async function textToQr(sock, msg, args, prefix) {
  try {
    if (!msg.text.startsWith(prefix + 'qr')) return

    const text = args.slice(1).join(' ')
    if (!text) {
      await sock.sendMessage(
        msg.key.remoteJid,
        { text: `⚠️ Contoh:\n${prefix}qr ini teks gua` },
        { quoted: msg }
      )
      return
    }

    // generate QR ke buffer
    const qrBuffer = await QRCode.toBuffer(text, {
      type: 'png',
      errorCorrectionLevel: 'H',
      margin: 2,
      scale: 8
    })

    await sock.sendMessage(
      msg.key.remoteJid,
      {
        image: qrBuffer,
        caption: '📎 QR Code'
      },
      { quoted: msg }
    )

  } catch (err) {
    console.error('❌ QR ERROR:', err)
    await sock.sendMessage(
      msg.key.remoteJid,
      { text: '❌ Gagal bikin QR.' },
      { quoted: msg }
    )
  }
}