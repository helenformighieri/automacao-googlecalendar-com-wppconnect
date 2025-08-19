const wppconnect = require('@wppconnect-team/wppconnect');
const open = require('open');
let clientInstance;
let lastQr = null;
let expressApp = null;

function setupQrRoute(app) {
  app.get('/qr', (req, res) => {
    if (!lastQr) {
      return res.send('QR Code ainda não gerado. Aguarde...');
    }
    res.send(`
      <html>
        <body style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;">
          <h2>Escaneie o QR Code no seu WhatsApp</h2>
          <img src="${lastQr}" style="width:350px;height:350px;" />
        </body>
      </html>
    `);
  });
}

async function startWpp(app) {
  expressApp = app;
  setupQrRoute(app);
  clientInstance = await wppconnect.create({
    session: 'notificador',
    catchQR: (base64Qrimg) => {
      lastQr = base64Qrimg;
      console.log('Abrindo QR Code no navegador...');
      open('http://localhost:3000/qr');
    },
    logQR: true,
  });
  return clientInstance;
}

async function sendMessage(phone, message) {
  if (!clientInstance) throw new Error("Cliente WPP não iniciado");
  await clientInstance.sendText(`${phone}@c.us`, message);
}

module.exports = { startWpp, sendMessage };
