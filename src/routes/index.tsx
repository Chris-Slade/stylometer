import { createFileRoute } from '@tanstack/react-router';

import { Workspace } from '#/components/Workspace';
import { AppStateProvider } from '#/state/AppState';

export const Route = createFileRoute('/')({ component: Home });

function Home() {
  return (
    <AppStateProvider>
      <Workspace />
    </AppStateProvider>
  );
}
