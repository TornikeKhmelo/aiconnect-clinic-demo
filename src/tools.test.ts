import { describe, expect, it } from 'vitest';
import type { Booking, BookingStore } from './clinic.ts';
import { freeSlots, DOCTORS } from './clinic.ts';
import { clinicTools, TOOL_DEFINITIONS } from './tools.ts';

function memoryStore(): BookingStore {
  const items: Booking[] = [];
  return { list: () => [...items], add: (booking) => items.push(booking) };
}

// Monday 5 January 2026, 08:00 local time: a fixed clock so the free times are stable.
const NOW = () => new Date(2026, 0, 5, 8, 0, 0);
const call = async (store: BookingStore, name: string, args: Record<string, unknown>) =>
  JSON.parse(String(await clinicTools(store, NOW).callTool(name, args)));

describe('clinic tools', () => {
  it('lists five tools, the reading ones marked read only', async () => {
    const tools = await clinicTools(memoryStore(), NOW).listTools();
    expect(tools.map((t) => t.name)).toEqual(['search_site', 'read_page', 'find_doctors', 'list_free_slots', 'book_appointment']);
    expect(TOOL_DEFINITIONS.filter((t) => t.annotations?.readOnlyHint).map((t) => t.name))
      .toEqual(['search_site', 'read_page', 'find_doctors', 'list_free_slots']);
  });

  it('search_site finds the price passage with its page path', async () => {
    const hits = await call(memoryStore(), 'search_site', { query: 'cardiology ECG price' });
    expect(hits[0].url).toBe('/prices');
    expect(hits[0].text).toContain('120 GEL');
  });

  it('search_site returns an empty list when nothing matches', async () => {
    expect(await call(memoryStore(), 'search_site', { query: 'zzzz' })).toEqual([]);
  });

  it('read_page refuses a path that is not a page', async () => {
    await expect(clinicTools(memoryStore(), NOW).callTool('read_page', { path: '/admin' })).rejects.toThrow(/No page/);
  });

  it('find_doctors filters by specialty and language', async () => {
    const doctors = await call(memoryStore(), 'find_doctors', { language: 'English' });
    expect(doctors.map((d: { id: string }) => d.id)).toEqual(['beridze', 'kapanadze', 'gelashvili']);
    const cardio = await call(memoryStore(), 'find_doctors', { specialty: 'cardiology' });
    expect(cardio).toHaveLength(1);
    expect(cardio[0].workingDays).toEqual(['Tuesday', 'Thursday']);
  });

  it('list_free_slots explains the working days when the doctor is off', async () => {
    const result = await call(memoryStore(), 'list_free_slots', { doctorId: 'lomidze', date: '2026-01-05' });
    expect(result.free).toEqual([]);
    expect(result.note).toContain('Tuesday, Thursday');
  });

  it('books a free slot once and then no longer offers it', async () => {
    const store = memoryStore();
    const { free } = await call(store, 'list_free_slots', { doctorId: 'beridze', date: '2026-01-06' });
    expect(free.length).toBeGreaterThan(0);
    const request = { doctorId: 'beridze', date: '2026-01-06', time: free[0], patientName: 'Ana Test', phone: '+995 555 12 34 56' };
    const first = await call(store, 'book_appointment', request);
    expect(first.booked).toBe(true);
    expect(first.reference).toMatch(/^LUM-/);
    const second = await call(store, 'book_appointment', request);
    expect(second).toEqual({ booked: false, reason: expect.stringContaining('is not free') });
    expect(freeSlots(DOCTORS[0], '2026-01-06', store.list(), NOW())).not.toContain(free[0]);
  });

  it('refuses a booking without a valid phone, a bad date or a time in the past', async () => {
    const store = memoryStore();
    const base = { doctorId: 'beridze', date: '2026-01-06', time: '09:20', patientName: 'Ana Test', phone: '+995 555 12 34 56' };
    expect((await call(store, 'book_appointment', { ...base, phone: 'call me' })).booked).toBe(false);
    expect((await call(store, 'book_appointment', { ...base, date: '06/01/2026' })).booked).toBe(false);
    expect((await call(store, 'book_appointment', { ...base, date: '2026-01-02' })).booked).toBe(false);
    expect(store.list()).toHaveLength(0);
  });
});
