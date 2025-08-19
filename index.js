
require('dotenv').config();
const express = require('express');
const cron = require('node-cron');
const {
  getAuthUrl,
  setCredentials,
  loadCredentials,
  getTodayEvents
} = require('./services/googleCalendar');
const { getAllCalendarsEvents } = require('./services/getAllCalendarsEvents');
const { startWpp, sendMessage } = require('./services/whatsapp');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.redirect(getAuthUrl());
});

app.get('/oauth2callback', async (req, res) => {
  const code = req.query.code;
  await setCredentials(code);
  res.send('Autorizado com sucesso! Você já pode fechar essa aba.');
});

app.listen(3000, async () => {
  console.log('Servidor rodando em http://localhost:3000');
  wppClient = await startWpp(app);
  wppClient.onMessage(async (message) => {
    if (message.from === `${process.env.WPP_PHONE}@c.us` && message.body) {
      const match = message.body.match(/^feito\s+(\w+)/i);
      if (match) {
        const tarefaId = match[1];
        const tarefa = tarefasPendentes[tarefaId];
        if (tarefa) {
          try {
            const auth = loadCredentials();
            const calendar = require('googleapis').google.calendar({ version: 'v3', auth });
            const eventRes = await calendar.events.get({ calendarId: 'primary', eventId: tarefa.eventId });
            const event = eventRes.data;
            if (!event.summary.startsWith('[Feito]')) {
              event.summary = `[Feito] ${event.summary}`;
              await calendar.events.update({ calendarId: 'primary', eventId: tarefa.eventId, resource: event });
            }
            await sendMessage(process.env.WPP_PHONE, `✅ Tarefa "${event.summary}" marcada como feita e atualizada no Google Calendar!`);
          } catch (err) {
            await sendMessage(process.env.WPP_PHONE, `Tarefa marcada como feita, mas não foi possível atualizar no Google Calendar: ${err.message}`);
          }
          delete tarefasPendentes[tarefaId];
        } else {
          await sendMessage(process.env.WPP_PHONE, `Tarefa não encontrada para o código: ${tarefaId}`);
        }
      }
    }
  });
});

cron.schedule('0 7 * * *', async () => {
  console.log("Buscando eventos e tarefas...");
  const auth = loadCredentials();
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const eventos = await getAllCalendarsEvents(auth, now, tomorrow);

  if (!eventos || eventos.length === 0) return;

  let mensagemEventos = '📅 Compromissos de hoje:\n\n';
  let mensagemTarefas = '✅ Tarefas de hoje:\n\n';
  tarefasPendentes = {};
  eventos.forEach(e => {
    const hora = new Date(e.start.dateTime || e.start.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const data = new Date(e.start.dateTime || e.start.date);
    const dia = data.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' });
    const calName = e._calendarName ? ` (${e._calendarName})` : '';
    if (e.eventType === 'task' || (e.summary && /tarefa|task/i.test(e.summary))) {
      const tarefaId = e.id || Math.random().toString(36).substring(2, 8);
      tarefasPendentes[tarefaId] = { summary: e.summary, eventId: e.id };
      mensagemTarefas += `- ${e.summary} (${dia} às ${hora}) [Código: ${tarefaId}]\n`;
    } else {
      mensagemEventos += `- ${e.summary} (${dia} às ${hora})\n`;
    }
  });

  if (mensagemEventos.trim() !== '📅 Compromissos de hoje:') {
    await sendMessage(process.env.WPP_PHONE, mensagemEventos);
  }
  if (mensagemTarefas.trim() !== '✅ Tarefas de hoje:') {
    await sendMessage(process.env.WPP_PHONE, mensagemTarefas);
  }
});

cron.schedule('0 7 * * 1', async () => {
  console.log("Buscando eventos e tarefas da semana...");
  const auth = loadCredentials();
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + (7 - start.getDay()));
  end.setHours(23, 59, 59, 999);

  const eventos = await getAllCalendarsEvents(auth, start, end);

  if (!eventos || eventos.length === 0) return;

  let mensagem = '📋 Tarefas e Compromissos da semana:\n\n';
  eventos.forEach(e => {
    const data = new Date(e.start.dateTime || e.start.date);
    const dia = data.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' });
    const hora = data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const calName = e._calendarName ? ` (${e._calendarName})` : '';
    if (e.eventType === 'task' || (e.summary && /tarefa|task/i.test(e.summary))) {
      mensagem += `✅ Tarefa: ${e.summary} - ${dia} às ${hora}\n`;
    } else {
      mensagem += `📅 Evento: ${e.summary} - ${dia} às ${hora}\n`;
    }
  });

  await sendMessage(process.env.WPP_PHONE, mensagem);
});
