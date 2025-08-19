const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');
const TOKEN_PATH = path.join(__dirname, 'tokens.json');

const oAuth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT
);

function getAuthUrl() {
  const scopes = ['https://www.googleapis.com/auth/calendar.readonly'];

  return oAuth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: scopes,
    prompt: 'consent'
  });
}

async function setCredentials(code) {
  const { tokens } = await oAuth2Client.getToken(code);
  oAuth2Client.setCredentials(tokens);
  fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokens));
  console.log('✅ Tokens salvos com sucesso!');
}

function loadCredentials() {
  if (!fs.existsSync(TOKEN_PATH)) {
    throw new Error('⚠️ Token não encontrado. Acesse / para autenticar primeiro.');
  }

  const raw = fs.readFileSync(TOKEN_PATH);
  const tokens = JSON.parse(raw);
  oAuth2Client.setCredentials(tokens);
  return oAuth2Client;
}

async function getTodayEvents(auth) {
  const calendar = google.calendar({ version: 'v3', auth });

  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const res = await calendar.events.list({
    calendarId: 'primary',
    timeMin: now.toISOString(),
    timeMax: tomorrow.toISOString(),
    singleEvents: true,
    orderBy: 'startTime',
  });

  return res.data.items;
}
async function getTodayEvents(auth, start, end) {
  const calendar = google.calendar({ version: 'v3', auth });

  let timeMin, timeMax;
  if (start && end) {
    timeMin = start.toISOString();
    timeMax = end.toISOString();
  } else {
    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    timeMin = now.toISOString();
    timeMax = tomorrow.toISOString();
  }

  const res = await calendar.events.list({
    calendarId: 'primary',
    timeMin,
    timeMax,
    singleEvents: true,
    orderBy: 'startTime',
  });

  return res.data.items;
}

module.exports = {
  getAuthUrl,
  setCredentials,
  loadCredentials,
  getTodayEvents
};
