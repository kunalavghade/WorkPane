import '../dev/previewChrome.js';
import '../styles.css';

import React from 'react';
import { createRoot } from 'react-dom/client';

import { PaneFlowProvider } from '../state/PaneFlowProvider';
import SidePanel from '../ui/SidePanel';
import { ConfirmProvider } from '../ui/feedback';

createRoot(document.getElementById('root')).render(
  <PaneFlowProvider>
    <ConfirmProvider>
      <SidePanel />
    </ConfirmProvider>
  </PaneFlowProvider>
);
