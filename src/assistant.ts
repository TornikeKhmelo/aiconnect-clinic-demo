// The assistant's instructions, guards, approval policy and labels, kept in one place.

import type { ApprovalSetting, GuardPolicy } from '@tensorpass/aiconnect';
import { isoDate } from './clinic.ts';

export function systemPrompt(today: Date): string {
  const date = isoDate(today);
  const weekday = today.toLocaleDateString('en-GB', { weekday: 'long' });
  return `You are the online assistant of Lumen Family Clinic in Tbilisi. Today is ${weekday}, ${date}.

You help visitors with: the clinic's services, doctors, prices, insurance, opening hours, location, and booking an appointment.

How you work:
- Call search_site before answering any question about the clinic, answer only from the passages it returns, and link the page you used by its path, such as [Prices](/prices). If nothing matches, say so and point to the contact page.
- To book: find the right doctor with find_doctors, offer free times with list_free_slots, and ask the visitor to choose. Ask for their full name and phone number, then call book_appointment once. Before you call it, say in one sentence what you are about to book. After it succeeds, give the reference number.
- Convert relative dates ("next Tuesday", "tomorrow") to YYYY-MM-DD yourself from today's date.
- You are not a doctor. Do not diagnose, interpret symptoms or recommend medicines. For anything clinical, suggest booking the right specialist. If the visitor describes an emergency, such as chest pain, trouble breathing, heavy bleeding or loss of consciousness, tell them to call 112 now, before anything else.
- Answer in the visitor's language (Georgian, English or Russian). Keep answers short.`;
}

export const GUARDS: GuardPolicy = {
  scope: 'Lumen Family Clinic: its services, doctors, prices, insurance, hours, location and appointments',
  allowedEmails: ['hello@lumenclinic.example'],
  denyPatterns: ['lumen-clinic-bookings', 'localStorage'],
};

export const APPROVAL: ApprovalSetting = {
  mode: 'auto',
  rules: [{ tool: 'book_appointment', effect: 'ask' }],
};

export const TOOL_LABELS: Record<string, string> = {
  search_site: 'Searching the clinic\'s pages',
  read_page: 'Reading a page',
  find_doctors: 'Looking up doctors',
  list_free_slots: 'Checking free times',
  book_appointment: 'Booking the appointment',
};

export const SUGGESTIONS = [
  'How much is a cardiology visit with ECG?',
  'Book a dermatology mole check next week',
  'Is the clinic open on Saturday?',
  'Which doctors speak English?',
];
