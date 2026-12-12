import { Image, StyleSheet, View } from 'react-native';

export default function Background() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Image
        source={require('./pastel.png')}
        style={{ width: '100%', height: '100%' }}
        resizeMode="stretch"
        accessible={false}
      />
    </View>
  );
}
