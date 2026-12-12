import { useCallback, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { today } from './plants';

export default function useLocalDate() {
  const [date, setDate] = useState(today);

  useFocusEffect(
    useCallback(() => {
      let timer;
      const refresh = () => setDate(today());
      const onAppStateChange = (state) => {
        clearInterval(timer);
        if (state === 'active' || state == null) {
          refresh();
          timer = setInterval(refresh, 30_000);
        }
      };

      refresh();
      onAppStateChange(AppState.currentState);
      const subscription = AppState.addEventListener('change', onAppStateChange);
      return () => {
        clearInterval(timer);
        subscription.remove();
      };
    }, [])
  );

  return date;
}
