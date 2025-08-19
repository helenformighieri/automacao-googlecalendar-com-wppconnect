const { google } = require('googleapis');

async function getAllCalendarsEvents(auth, start, end) {
  const calendar = google.calendar({ version: 'v3', auth });
  const calendarListRes = await calendar.calendarList.list();
  const calendars = calendarListRes.data.items || [];
  let allEvents = [];
  for (const cal of calendars) {
    try {
      const res = await calendar.events.list({
        calendarId: cal.id,
        timeMin: start ? start.toISOString() : undefined,
        timeMax: end ? end.toISOString() : undefined,
        singleEvents: true,
        orderBy: 'startTime',
      });
      const events = res.data.items || [];
      events.forEach(ev => ev._calendarName = cal.summary);
      allEvents = allEvents.concat(events);
    } catch (err) {
      continue;
    }
  }
  return allEvents;
}

module.exports = { getAllCalendarsEvents };
