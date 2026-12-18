import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AiConnect } from '@tensorpass/aiconnect';
import { AiConnectProvider } from '@tensorpass/aiconnect-react';
import '@tensorpass/aiconnect-react/styles.css';
import './styles.css';
import { App } from './App.tsx';

// The site key is public (it names the site on TensorPass's sign-in page). With it, visitors without AI Wallet
// get 3 free answers. Create one at https://plan.tensorpass.app and set VITE_TENSORPASS_SITE_KEY.
const siteKey = import.meta.env.VITE_TENSORPASS_SITE_KEY as string | undefined;
const client = new AiConnect(siteKey ? { siteKey } : {});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AiConnectProvider client={client} locale="en">
      <App />
    </AiConnectProvider>
  </StrictMode>,
);
