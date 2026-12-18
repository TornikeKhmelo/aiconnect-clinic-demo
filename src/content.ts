// The clinic's pages, written as Markdown-like text with `#` headings. They are rendered on the site
// and indexed for the assistant's `search_site` tool, so the chat answers only from what the site publishes.
// Lumen Family Clinic is fictional: this is a demo of AI Connect, not a real medical service.

export interface SitePage {
  path: string;
  title: string;
  summary: string;
  text: string;
}

export const PAGES: SitePage[] = [
  {
    path: '/',
    title: 'Lumen Family Clinic',
    summary: 'A family clinic in Vake, Tbilisi, for children and adults.',
    text: `# About the clinic

Lumen Family Clinic is a family medicine clinic in the Vake district of Tbilisi. We see children and adults for check-ups, chronic conditions, vaccinations and specialist consultations. Most appointments are available the same week.

# Opening hours

Monday to Friday: 09:00 to 20:00.
Saturday: 10:00 to 16:00.
Sunday: closed. On Sundays, call the on-call nurse line for advice.

# Emergencies

We are not an emergency department. In an emergency, call 112 or go to the nearest hospital emergency department.

# Languages

Our doctors consult in Georgian, English and Russian.`,
  },
  {
    path: '/services',
    title: 'Services',
    summary: 'Family medicine, paediatrics, cardiology, dermatology, laboratory tests and vaccinations.',
    text: `# Family medicine

Annual check-ups, blood pressure and diabetes follow-up, sick notes and referrals. A standard consultation lasts 20 minutes.

# Paediatrics

Check-ups from birth to 17 years, growth monitoring and the national vaccination schedule. Parents can book two children in back-to-back slots.

# Cardiology

Consultations with ECG included. An echocardiogram can be added at the same visit when the cardiologist recommends it.

# Dermatology

Skin and mole checks, acne and eczema treatment. Mole checks use dermatoscopy and photos are kept in your record.

# Laboratory

Blood tests are taken Monday to Saturday from 09:00 to 11:00. Most results arrive in your patient account within 24 hours. Fasting for 8 to 10 hours is needed for glucose and cholesterol tests.

# Vaccinations

Flu vaccines every autumn, travel vaccines and the national schedule for children. Bring your vaccination booklet if you have one.`,
  },
  {
    path: '/doctors',
    title: 'Our doctors',
    summary: 'The clinic\'s doctors and their specialties.',
    text: `# Dr. Nino Beridze, family medicine

Family physician with 12 years of experience. Consults in Georgian and English. Special interest in diabetes and hypertension care.

# Dr. Giorgi Kapanadze, paediatrics

Paediatrician with 9 years of experience. Consults in Georgian, English and Russian.

# Dr. Tamar Lomidze, cardiology

Cardiologist with 15 years of experience. Consults in Georgian and Russian. Performs ECG and echocardiography.

# Dr. Levan Gelashvili, dermatology

Dermatologist with 7 years of experience. Consults in Georgian and English. Mole checks with dermatoscopy.`,
  },
  {
    path: '/prices',
    title: 'Prices and insurance',
    summary: 'Consultation prices, insurance partners and payment methods.',
    text: `# Consultation prices

Family medicine consultation: 60 GEL.
Paediatric consultation: 60 GEL.
Cardiology consultation with ECG: 120 GEL.
Echocardiogram added to a cardiology visit: 80 GEL.
Dermatology consultation: 90 GEL. A full mole check with dermatoscopy: 140 GEL.
Basic blood panel: 45 GEL.

# Insurance

We work directly with Mtatsminda Health, Kartli Insurance and Rioni Life (fictional insurers for this demo). With these insurers you pay only your co-payment at the desk. With other insurers, you pay the full price and we give you the documents for a refund.

# Payment

We accept cash, cards and Apple Pay. Payment is taken at the desk after the visit.`,
  },
  {
    path: '/appointments',
    title: 'Appointments',
    summary: 'How to book, change or cancel an appointment.',
    text: `# Booking

Book online with the clinic assistant, or call the desk at +995 32 200 00 00 (demo number). You need your full name and a phone number. New patients should arrive 10 minutes early to register.

# Changing or cancelling

Change or cancel at least 24 hours before your appointment by calling the desk. Late cancellations and missed appointments are not charged the first time.

# What to bring

Your ID or passport, your insurance card, and any recent test results or prescriptions.`,
  },
  {
    path: '/contact',
    title: 'Contact',
    summary: 'Address, phone and email.',
    text: `# Address

14 Chavchavadze Avenue, Vake, Tbilisi. Second floor, entrance from the courtyard. Parking is available in the courtyard.

# Phone and email

Desk: +995 32 200 00 00 (demo number).
Email: hello@lumenclinic.example
On-call nurse line on Sundays: +995 32 200 00 01 (demo number).`,
  },
];

export function findPage(path: string): SitePage | undefined {
  const clean = path.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  return PAGES.find((page) => page.path === clean);
}
