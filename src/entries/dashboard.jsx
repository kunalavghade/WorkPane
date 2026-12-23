import '../dev/previewChrome.js';
import '../styles.css';

import React from 'react';
import { createRoot } from 'react-dom/client';

import { PaneFlowProvider } from '../state/PaneFlowProvider';
import Dashboard from '../ui/Dashboard';
import { ConfirmProvider } from '../ui/feedback';

createRoot(document.getElementById('root')).render(
  <PaneFlowProvider>
    <ConfirmProvider>
      <Dashboard />
    </ConfirmProvider>
  </PaneFlowProvider>
);
