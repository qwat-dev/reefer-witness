import '@fontsource-variable/archivo/wdth.css';
import './styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';

const root = createRoot(document.getElementById('root')!);
// Inside another site's frame, a hidden page could trick someone into clicking here. Static hosting cannot send the header that forbids it.
if (window.top !== window.self) root.render(<a href={location.href} target="_blank" rel="noopener noreferrer">Reefer Witness</a>);
else root.render(
  <StrictMode>
    <App />
  </StrictMode>,
);
