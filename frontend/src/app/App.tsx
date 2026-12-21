import { QueryProvider } from './providers/QueryProvider';
import { ToastProvider } from './providers/ToastProvider';
import { AppRouter } from './router/AppRouter';

export function App() {
  return (
    <QueryProvider>
      <AppRouter />
      <ToastProvider />
    </QueryProvider>
  );
}
