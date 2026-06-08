import { AppProviders } from './application/providers/AppProviders';
import { AppRoutes } from './presentation/routes';

export function App(): JSX.Element {
  return (
    <AppProviders>
      <AppRoutes />
    </AppProviders>
  );
}
