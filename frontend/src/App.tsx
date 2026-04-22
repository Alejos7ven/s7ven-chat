import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { client } from './apolloClient';
import type { RootState } from './store';
import Auth from './components/Auth';
import Layout from './components/Layout';

function App() {
  const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);

  // Reset Apollo store when authentication changes to clear old data
  useEffect(() => {
    client.resetStore().catch(() => {}); // Catch errors if logout happens before refetch
  }, [isAuthenticated]);

  return (
    <div className="app-container" style={{ height: '100dvh', width: '100vw' }}>
      {isAuthenticated ? <Layout /> : <Auth />}
    </div>
  );
}

export default App;
