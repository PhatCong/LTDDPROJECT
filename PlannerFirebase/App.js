import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastProvider } from './src/components/ui';
import { getActiveName } from './src/firebase/accountService';
import { signIn } from './src/firebase/userService';
import WelcomeScreen from './src/screens/WelcomeScreen';
import MainScreen from './src/screens/MainScreen';
import ProfileScreen from './src/screens/ProfileScreen';

export default function App() {
  const [booting, setBooting] = useState(true);
  const [savedName, setSavedName] = useState('');
  const [session, setSession] = useState(null); // { name, userId }
  const [screen, setScreen] = useState('welcome'); // welcome | main | profile

  useEffect(() => {
    getActiveName().then((n) => { setSavedName(n); setBooting(false); });
  }, []);

  // Nút Back của Android: Hồ sơ -> Chính -> Chào
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'profile') { setScreen('main'); return true; }
      if (screen === 'main') { goWelcome(); return true; }
      return false;
    });
    return () => sub.remove();
  });

  const goWelcome = useCallback(() => {
    if (session) setSavedName(session.name);
    setScreen('welcome');
  }, [session]);

  const handleContinue = async (name) => {
    const userId = await signIn(name);
    setSession({ name, userId });
    setScreen('main');
  };

  if (booting) return <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator /></View>;

  return (
    <SafeAreaProvider>
      <ToastProvider>
        <StatusBar style="dark" />
        {screen === 'welcome' && <WelcomeScreen initialName={savedName} onContinue={handleContinue} />}
        {session && screen !== 'welcome' && (
          // Giữ MainScreen luôn được mount khi mở Hồ sơ để không mất trang/danh sách đang xem
          <View style={{ flex: 1, display: screen === 'main' ? 'flex' : 'none' }}>
            <MainScreen key={session.userId} userId={session.userId} username={session.name}
              onProfile={() => setScreen('profile')} onSwitchUser={goWelcome} />
          </View>
        )}
        {screen === 'profile' && session && (
          <ProfileScreen userId={session.userId} username={session.name} onBack={() => setScreen('main')} />
        )}
      </ToastProvider>
    </SafeAreaProvider>
  );
}
