import { useEffect, useMemo, useRef, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { AiChatPopup } from '@tensorpass/aiconnect-react';
import type { AiModuleHandle } from '@tensorpass/aiconnect-react';
import type { ToolCall } from '@tensorpass/aiconnect';
import { PAGES, findPage } from './content.ts';
import type { SitePage } from './content.ts';
import { DOCTORS } from './clinic.ts';
import { clinicTools } from './tools.ts';
import { APPROVAL, GUARDS, SUGGESTIONS, TOOL_LABELS, systemPrompt } from './assistant.ts';

function usePath(): [string, (path: string) => void] {
  const [path, setPath] = useState(() => location.pathname);
  useEffect(() => {
    const onPop = () => setPath(location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const go = (next: string) => {
    if (next !== location.pathname) {
      history.pushState(null, '', next);
      setPath(next);
      window.scrollTo(0, 0);
    }
  };
  return [path, go];
}

// The pages are plain text with `#` headings; blank-line-free lines become paragraphs.
function PageBody({ page }: { page: SitePage }) {
  const blocks: ReactNode[] = [];
  page.text.split('\n').forEach((line, index) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return;
    }
    const heading = /^#{1,6}\s+(.+)$/.exec(trimmed);
    blocks.push(heading ? <h2 key={index}>{heading[1]}</h2> : <p key={index}>{trimmed}</p>);
  });
  return <div className="page-body">{blocks}</div>;
}

function BookingSummary({ call }: { call: ToolCall }) {
  const args = call.arguments;
  const doctor = DOCTORS.find((d) => d.id === args.doctorId);
  return (
    <dl className="booking-summary">
      <dt>Doctor</dt><dd>{doctor ? `${doctor.name}, ${doctor.specialty}` : String(args.doctorId)}</dd>
      <dt>When</dt><dd>{String(args.date)} at {String(args.time)}</dd>
      <dt>Patient</dt><dd>{String(args.patientName)}</dd>
      <dt>Phone</dt><dd>{String(args.phone)}</dd>
      {doctor ? <><dt>Price</dt><dd>{doctor.price} GEL, paid at the desk</dd></> : null}
    </dl>
  );
}

export function App() {
  const [path, go] = usePath();
  const page = findPage(path) ?? PAGES[0];
  const tools = useMemo(() => clinicTools(), []);
  const system = useMemo(() => systemPrompt(new Date()), []);
  const chat = useRef<AiModuleHandle>(null);
  const [open, setOpen] = useState(false);

  const onNav = (event: MouseEvent<HTMLAnchorElement>, to: string) => {
    event.preventDefault();
    go(to);
  };
  const ask = (question: string) => {
    setOpen(true);
    chat.current?.ask(question);
  };

  return (
    <>
      <div className="demo-banner">
        Demo site: Lumen Family Clinic is fictional. Built with <a href="https://github.com/tensorpass/aiconnect">AI Connect</a> by Tornike Khmelidze.
      </div>
      <header className="site-header">
        <a className="brand" href="/" onClick={(e) => onNav(e, '/')}>
          <span className="brand-mark" aria-hidden="true">+</span> Lumen Family Clinic
        </a>
        <nav>
          {PAGES.filter((p) => p.path !== '/').map((p) => (
            <a key={p.path} href={p.path} onClick={(e) => onNav(e, p.path)} aria-current={p.path === page.path ? 'page' : undefined}>
              {p.title}
            </a>
          ))}
        </nav>
      </header>

      {page.path === '/' ? (
        <section className="hero">
          <h1>Family care in Vake, Tbilisi</h1>
          <p>Check-ups, children's care, cardiology and dermatology. Ask our assistant anything about the clinic, or book a visit in a minute.</p>
          <div className="hero-actions">
            {SUGGESTIONS.map((s) => (
              <button key={s} type="button" onClick={() => ask(s)}>{s}</button>
            ))}
          </div>
          <p className="hero-note">The assistant runs on your own AI account through AI Wallet, so the clinic pays nothing per answer. With the site key set, you get 3 free answers without installing anything.</p>
        </section>
      ) : null}

      <main className="page">
        {page.path !== '/' ? <h1>{page.title}</h1> : null}
        <PageBody page={page} />
      </main>

      <footer className="site-footer">
        <span>14 Chavchavadze Avenue, Vake, Tbilisi</span>
        <span>In an emergency, call 112.</span>
      </footer>

      <AiChatPopup
        ref={chat}
        open={open}
        onOpenChange={setOpen}
        system={system}
        tools={tools}
        title="Lumen assistant"
        intro="Hi! I can answer questions about the clinic and book an appointment for you. I can't give medical advice."
        placeholder="Ask or book a visit"
        suggestions={SUGGESTIONS}
        toolLabels={TOOL_LABELS}
        guards={GUARDS}
        approval={APPROVAL}
        approvalDetails={(call) => (call.name === 'book_appointment' ? <BookingSummary call={call} /> : undefined)}
        footer={<span>Demo clinic. Not medical advice. In an emergency, call 112.</span>}
        launcherLabel="Ask the clinic"
      />
    </>
  );
}
