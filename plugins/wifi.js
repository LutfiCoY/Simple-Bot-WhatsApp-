import { exec } from "child_process"

function run(cmd) {
  return new Promise((resolve, reject) => {
    exec(cmd, (err, stdout, stderr) => {
      if (err) return reject(stderr || err.message)
      resolve(stdout)
    })
  })
}

export default async function wifiScan(sock, msg, args, prefix) {
  try {

    if (
      !msg.text.startsWith(prefix + "wifi1") &&
      !msg.text.startsWith(prefix + "wifi2")
    ) return

    let subnet = msg.text.startsWith(prefix + "wifi1")
      ? "192.168.0.0/24"
      : "192.168.1.0/24"

    await sock.sendMessage(
      msg.key.remoteJid,
      { text: `📡 Scan jaringan ${subnet}...` },
      { quoted: msg }
    )

    const stdout = await run(`nmap -sn -T4 ${subnet}`)

    const regex = /Nmap scan report for ([0-9.]+)/g

    let hosts = []
    let match

    while ((match = regex.exec(stdout)) !== null) {
      hosts.push(match[1])
    }

    if (!hosts.length) {
      await sock.sendMessage(
        msg.key.remoteJid,
        { text: "❌ Tidak ada host terdeteksi" },
        { quoted: msg }
      )
      return
    }

    let teks = `📶 WIFI SCANNER\n`
    teks += `━━━━━━━━━━━━━━━\n`
    teks += `🌐 Subnet: ${subnet}\n`
    teks += `🖥️ Host Aktif: ${hosts.length}\n\n`

    hosts.forEach((ip, i) => {

      let info = ip.endsWith(".1")
        ? "Router"
        : "Device"

      teks += `${i + 1}. ${ip}\n`
      teks += `   └ ${info}\n`
    })

    teks += `\n✅ Scan selesai`

    await sock.sendMessage(
      msg.key.remoteJid,
      { text: teks },
      { quoted: msg }
    )

  } catch (err) {

    console.error("❌ WIFI ERROR:", err)

    await sock.sendMessage(
      msg.key.remoteJid,
      {
        text:
          "❌ Gagal scan wifi\n\n" +
          "Pastikan:\n" +
          "• nmap sudah terinstall\n" +
          "• Bot berjalan di Termux\n" +
          "• Device terhubung ke WiFi"
      },
      { quoted: msg }
    )
  }
}
