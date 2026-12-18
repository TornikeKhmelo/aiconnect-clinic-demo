// The clinic's schedule: doctors, their working days, free slots and bookings. In this demo the bookings live in
// the visitor's own browser (localStorage), so the site has no backend. A real clinic would serve these as MCP
// tools on its server and check every booking there.

export type Specialty = 'family medicine' | 'paediatrics' | 'cardiology' | 'dermatology';

export interface Doctor {
  id: string;
  name: string;
  specialty: Specialty;
  languages: string[];
  // 1 = Monday ... 6 = Saturday
  days: number[];
  slotMinutes: number;
  price: number;
}

export const DOCTORS: Doctor[] = [
  { id: 'beridze', name: 'Dr. Nino Beridze', specialty: 'family medicine', languages: ['Georgian', 'English'],
    days: [1, 2, 3, 4, 5], slotMinutes: 20, price: 60 },
  { id: 'kapanadze', name: 'Dr. Giorgi Kapanadze', specialty: 'paediatrics', languages: ['Georgian', 'English', 'Russian'],
    days: [1, 3, 5, 6], slotMinutes: 20, price: 60 },
  { id: 'lomidze', name: 'Dr. Tamar Lomidze', specialty: 'cardiology', languages: ['Georgian', 'Russian'],
    days: [2, 4], slotMinutes: 30, price: 120 },
  { id: 'gelashvili', name: 'Dr. Levan Gelashvili', specialty: 'dermatology', languages: ['Georgian', 'English'],
    days: [1, 2, 4, 6], slotMinutes: 30, price: 90 },
];

export interface Booking {
  id: string;
  doctorId: string;
  date: string;
  time: string;
  patientName: string;
  phone: string;
  reason: string;
  createdAt: string;
}

export interface BookingStore {
  list(): Booking[];
  add(booking: Booking): void;
}

const STORAGE_KEY = 'lumen-clinic-bookings';

export function browserStore(storage: Storage | undefined = globalThis.localStorage): BookingStore {
  let memory: Booking[] = [];
  return {
    list() {
      try {
        const raw = storage?.getItem(STORAGE_KEY);
        return raw ? (JSON.parse(raw) as Booking[]) : memory;
      } catch {
        return memory;
      }
    },
    add(booking) {
      const next = [...this.list(), booking];
      memory = next;
      try {
        storage?.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Storage can be full or blocked; the booking still holds for this page.
      }
    },
  };
}

export function findDoctors(query: { specialty?: string; language?: string }): Doctor[] {
  const specialty = query.specialty?.trim().toLowerCase();
  const language = query.language?.trim().toLowerCase();
  return DOCTORS.filter((doctor) =>
    (!specialty || doctor.specialty.includes(specialty) || specialty.includes(doctor.specialty.split(' ')[0]))
    && (!language || doctor.languages.some((l) => l.toLowerCase() === language)));
}

const pad = (n: number) => String(n).padStart(2, '0');

export function isoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseIsoDate(text: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
  if (!match) {
    return null;
  }
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return isoDate(date) === text.trim() ? date : null;
}

// Opening hours per weekday, in minutes from midnight: weekdays 09:00 to 20:00, Saturday 10:00 to 16:00.
function hoursOf(day: number): [number, number] | null {
  if (day >= 1 && day <= 5) {
    return [9 * 60, 20 * 60];
  }
  return day === 6 ? [10 * 60, 16 * 60] : null;
}

// A fixed pattern of already-taken slots, so the demo schedule looks lived in and is the same for every visitor.
function takenByOthers(doctorId: string, date: string, time: string): boolean {
  let hash = 0;
  for (const char of `${doctorId}|${date}|${time}`) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return hash % 3 === 0;
}

export function freeSlots(doctor: Doctor, date: string, bookings: Booking[], now = new Date()): string[] {
  const day = parseIsoDate(date);
  if (!day || !doctor.days.includes(day.getDay())) {
    return [];
  }
  const hours = hoursOf(day.getDay());
  if (!hours) {
    return [];
  }
  const slots: string[] = [];
  for (let minute = hours[0]; minute + doctor.slotMinutes <= hours[1]; minute += doctor.slotMinutes) {
    const time = `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;
    const start = new Date(day);
    start.setHours(Math.floor(minute / 60), minute % 60, 0, 0);
    if (start <= now) {
      continue;
    }
    const booked = bookings.some((b) => b.doctorId === doctor.id && b.date === date && b.time === time);
    if (!booked && !takenByOthers(doctor.id, date, time)) {
      slots.push(time);
    }
  }
  return slots;
}

export class BookingError extends Error {}

export function book(
  store: BookingStore,
  request: { doctorId: string; date: string; time: string; patientName: string; phone: string; reason?: string },
  now = new Date(),
): Booking {
  const doctor = DOCTORS.find((d) => d.id === request.doctorId);
  if (!doctor) {
    throw new BookingError(`There is no doctor with the id "${request.doctorId}". Call find_doctors for the ids.`);
  }
  const name = request.patientName.trim();
  const phone = request.phone.trim();
  if (name.length < 2) {
    throw new BookingError('The patient\'s full name is needed to book.');
  }
  if (!/^\+?[\d\s()-]{7,20}$/.test(phone)) {
    throw new BookingError('A valid phone number is needed to book.');
  }
  const day = parseIsoDate(request.date);
  if (!day) {
    throw new BookingError('The date must be written as YYYY-MM-DD.');
  }
  const limit = new Date(now);
  limit.setDate(limit.getDate() + 60);
  if (day > limit) {
    throw new BookingError('Appointments can be booked at most 60 days ahead.');
  }
  if (!freeSlots(doctor, request.date, store.list(), now).includes(request.time)) {
    throw new BookingError(`${request.time} on ${request.date} is not free with ${doctor.name}. Call list_free_slots for the free times.`);
  }
  const booking: Booking = {
    id: `LUM-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    doctorId: doctor.id,
    date: request.date,
    time: request.time,
    patientName: name,
    phone,
    reason: (request.reason ?? '').trim().slice(0, 200),
    createdAt: now.toISOString(),
  };
  store.add(booking);
  return booking;
}
