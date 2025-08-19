jest.mock('googleapis', () => {
  const calendarListMock = {
    list: jest.fn().mockResolvedValue({
      data: { items: [{ id: 'cal1', summary: 'Calendário 1' }] }
    })
  };
  const eventsMock = {
    list: jest.fn().mockResolvedValue({
      data: { items: [{ id: 'evt1', summary: 'Evento 1' }] }
    })
  };
  return {
    google: {
      calendar: jest.fn(() => ({
        calendarList: calendarListMock,
        events: eventsMock
      }))
    }
  };
});

const { getAllCalendarsEvents } = require('../services/getAllCalendarsEvents');
const { google } = require('googleapis');

jest.mock('googleapis', () => {
  const calendarListMock = {
    list: jest.fn().mockResolvedValue({
      data: { items: [{ id: 'cal1', summary: 'Calendário 1' }] }
    })
  };
  const eventsMock = {
    list: jest.fn().mockResolvedValue({
      data: { items: [{ id: 'evt1', summary: 'Evento 1' }] }
    })
  };
  return {
    google: {
      calendar: jest.fn(() => ({
        calendarList: calendarListMock,
        events: eventsMock
      }))
    }
  };
});

describe('getAllCalendarsEvents', () => {
  it('deve retornar um array de eventos para datas válidas', async () => {
    const auth = {};
    const start = new Date('2025-08-19T00:00:00Z');
    const end = new Date('2025-08-20T00:00:00Z');
    const eventos = await getAllCalendarsEvents(auth, start, end);
    expect(Array.isArray(eventos)).toBe(true);
    expect(eventos.length).toBe(1);
    expect(eventos[0].summary).toBe('Evento 1');
    expect(eventos[0]._calendarName).toBe('Calendário 1');
  });
});
