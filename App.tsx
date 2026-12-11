import React, { useEffect, useState } from 'react';
import { StatusBar, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastHost } from './src/components/ui';
import { AdminApp } from './src/navigation/AdminApp';
import { CustomerApp } from './src/navigation/CustomerApp';
import { LoginScreen } from './src/screens/LoginScreen';
import { SplashScreen } from './src/screens/SplashScreen';
import { useAuthStore } from './src/stores/useAuthStore';
import { ThemeProvider, useTheme } from './src/theme/ThemeProvider';

const SPLASH_DURATION_MS = 3500;

function AppShell() {
  const { colors, mode, isLoaded } = useTheme();
  const user = useAuthStore((s) => s.user);
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const [minSplashDone, setMinSplashDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMinSplashDone(true), SPLASH_DURATION_MS);
    return () => clearTimeout(timer);
  }, []);

  if (!isLoaded || !hasHydrated || !minSplashDone) {
    return <SplashScreen />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar barStyle={mode === 'dark' ? 'light-content' : 'dark-content'} />
      {!user ? (
        <LoginScreen />
      ) : user.role.slug === 'customer' ? (
        <CustomerApp key={user.id} />
      ) : (
        <AdminApp key={user.id} />
      )}
      <ToastHost />
    </View>
  );
}

export function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppShell />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

export default App;
