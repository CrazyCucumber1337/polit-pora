import { Image, StyleSheet } from 'react-native';

export const colors = {
  background: '#FFF5F6',
  ink: '#29232D',
  muted: '#706472',
  subtle: '#786C7B',
  accent: '#382C40',
  border: '#E8DCE5',
  surface: '#FFFFFF',
  due: '#9B405A',
  error: '#A32645',
};

export function PastelBackground() {
  return (
    <Image
      source={require('./pastel.png')}
      style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
      resizeMode="stretch"
      accessible={false}
      pointerEvents="none"
    />
  );
}
