// The assistant's tools, as an AI Connect ToolSource that runs in the visitor's browser. Reading tools carry
// `readOnlyHint`, so with approval on they run without a card; `book_appointment` changes data and always asks.

import type { ToolDefinition, ToolSource } from '@tensorpass/aiconnect';
import { PAGES, findPage } from './content.ts';
import { DOCTORS, BookingError, book, browserStore, findDoctors, freeSlots, isoDate, parseIsoDate } from './clinic.ts';
import type { BookingStore } from './clinic.ts';
import { buildIndex, searchIndex } from './search.ts';

const READ_ONLY = { readOnlyHint: true } as const;

export const TOOL_DEFINITIONS: ToolDefinition[] = [
  {
    name: 'search_site',
    title: 'Search the clinic\'s pages',
    description: 'Searches the clinic\'s own pages (services, doctors, prices, insurance, hours, appointments, contact) and returns the best passages with their page path. Call it before answering any question about the clinic, and search again with other words when it returns nothing.',
    annotations: READ_ONLY,
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string', description: 'Keywords to search for, such as "cardiology price" or "Saturday hours".' } },
      required: ['query'],
      additionalProperties: false,
    },
  },
  {
    name: 'read_page',
    title: 'Read a page',
    description: 'Returns the full text of one of the clinic\'s pages by its path, such as "/prices".',
    annotations: READ_ONLY,
    inputSchema: {
      type: 'object',
      properties: { path: { type: 'string', enum: PAGES.map((page) => page.path) } },
      required: ['path'],
      additionalProperties: false,
    },
  },
  {
    name: 'find_doctors',
    title: 'Find doctors',
    description: 'Lists the clinic\'s doctors with their id, specialty, languages, working days and consultation price. Filter by specialty (family medicine, paediatrics, cardiology, dermatology) and/or language.',
    annotations: READ_ONLY,
    inputSchema: {
      type: 'object',
      properties: {
        specialty: { type: 'string' },
        language: { type: 'string', description: 'Georgian, English or Russian.' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'list_free_slots',
    title: 'List free times',
    description: 'Lists a doctor\'s free appointment times on one date. Returns the working days instead when the doctor does not work that day.',
    annotations: READ_ONLY,
    inputSchema: {
      type: 'object',
      properties: {
        doctorId: { type: 'string', enum: DOCTORS.map((doctor) => doctor.id) },
        date: { type: 'string', description: 'The date as YYYY-MM-DD.' },
      },
      required: ['doctorId', 'date'],
      additionalProperties: false,
    },
  },
  {
    name: 'book_appointment',
    title: 'Book an appointment',
    description: 'Books a free time with a doctor for the visitor. Only call it after the visitor chose the doctor, the date and the time and gave their full name and phone number. The visitor confirms the booking on a card before it runs.',
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
    inputSchema: {
      type: 'object',
      properties: {
        doctorId: { type: 'string', enum: DOCTORS.map((doctor) => doctor.id) },
        date: { type: 'string', description: 'YYYY-MM-DD' },
        time: { type: 'string', description: 'HH:MM, one of the times list_free_slots returned.' },
        patientName: { type: 'string' },
        phone: { type: 'string' },
        reason: { type: 'string', description: 'A short reason for the visit, in the visitor\'s words. Optional.' },
      },
      required: ['doctorId', 'date', 'time', 'patientName', 'phone'],
      additionalProperties: false,
    },
  },
];

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const text = (value: unknown) => (typeof value === 'string' ? value : '');

export function clinicTools(store: BookingStore = browserStore(), clock: () => Date = () => new Date()): ToolSource {
  const index = buildIndex(PAGES);
  return {
    async listTools() {
      return TOOL_DEFINITIONS;
    },
    async callTool(name, args) {
      switch (name) {
        case 'search_site': {
          const hits = searchIndex(index, text(args.query), 5);
          return JSON.stringify(hits.map((hit) => ({ ...hit, text: hit.text.slice(0, 700) })));
        }
        case 'read_page': {
          const page = findPage(text(args.path));
          if (!page) {
            throw new Error(`No page at "${text(args.path)}". The pages are: ${PAGES.map((p) => p.path).join(', ')}.`);
          }
          return JSON.stringify({ url: page.path, title: page.title, text: page.text.slice(0, 6000) });
        }
        case 'find_doctors': {
          const doctors = findDoctors({ specialty: text(args.specialty), language: text(args.language) });
          return JSON.stringify(doctors.map((doctor) => ({
            id: doctor.id, name: doctor.name, specialty: doctor.specialty, languages: doctor.languages,
            workingDays: doctor.days.map((day) => WEEKDAYS[day]), consultationPriceGel: doctor.price,
            slotMinutes: doctor.slotMinutes,
          })));
        }
        case 'list_free_slots': {
          const doctor = DOCTORS.find((d) => d.id === text(args.doctorId));
          const day = parseIsoDate(text(args.date));
          if (!doctor) {
            throw new Error('Unknown doctorId. Call find_doctors for the ids.');
          }
          if (!day) {
            throw new Error('The date must be written as YYYY-MM-DD.');
          }
          const today = clock();
          if (!doctor.days.includes(day.getDay())) {
            return JSON.stringify({
              doctor: doctor.name, date: text(args.date), weekday: WEEKDAYS[day.getDay()], free: [],
              note: `${doctor.name} works on ${doctor.days.map((d) => WEEKDAYS[d]).join(', ')}.`, today: isoDate(today),
            });
          }
          return JSON.stringify({
            doctor: doctor.name, date: text(args.date), weekday: WEEKDAYS[day.getDay()],
            free: freeSlots(doctor, text(args.date), store.list(), today), today: isoDate(today),
          });
        }
        case 'book_appointment': {
          try {
            const booking = book(store, {
              doctorId: text(args.doctorId), date: text(args.date), time: text(args.time),
              patientName: text(args.patientName), phone: text(args.phone), reason: text(args.reason),
            }, clock());
            const doctor = DOCTORS.find((d) => d.id === booking.doctorId)!;
            return JSON.stringify({
              booked: true, reference: booking.id, doctor: doctor.name, date: booking.date, time: booking.time,
              priceGel: doctor.price, address: '14 Chavchavadze Avenue, Vake, Tbilisi',
              note: 'New patients arrive 10 minutes early with an ID and insurance card. This is a demo: no real appointment was made.',
            });
          } catch (error) {
            if (error instanceof BookingError) {
              return JSON.stringify({ booked: false, reason: error.message });
            }
            throw error;
          }
        }
        default:
          throw new Error(`Unknown tool ${name}`);
      }
    },
  };
}
