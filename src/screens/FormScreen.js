import Background from '../ui/Background';
import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { addPlant, updatePlant } from '../plants';
import { loadPlants, savePlants } from '../storage';
import { rescheduleAll } from '../notifications';

export default function FormScreen({ route, navigation }) {
  const editing = Boolean(route.params?.id);
  const [name, setName] = useState(route.params?.name ?? '');
  const [every, setEvery] = useState(route.params?.every ?? '3');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSave() {
    setBusy(true);
    setError('');
    try {
      const plants = await loadPlants();
      let result;
      if (editing) {
        result = updatePlant(plants, route.params.id, name, every);
      } else {
        result = addPlant(plants, name, every);
      }
      if (result.error) {
        setError(result.error);
        return;
      }
      await savePlants(result.plants);
      rescheduleAll(result.plants).catch(() => {});
      navigation.goBack();
    } catch {
      setError('Не удалось сохранить. Попробуйте ещё раз.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={s.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Background />
      <View style={s.content}>
        <Text style={s.label}>Название</Text>
        <TextInput
          style={s.input}
          value={name}
          onChangeText={setName}
          placeholder="Например, Фикус"
          placeholderTextColor="#887B82"
          accessibilityLabel="Название растения"
          maxLength={40}
          autoFocus
        />

        <Text style={s.label}>Поливать раз в (дней)</Text>
        <TextInput
          style={s.input}
          value={every}
          onChangeText={setEvery}
          keyboardType="number-pad"
          accessibilityLabel="Интервал в днях"
          maxLength={3}
        />

        {!!error && (
          <Text style={s.error} accessibilityRole="alert">{error}</Text>
        )}

        <Pressable
          style={[s.save, busy && s.disabled]}
          onPress={onSave}
          disabled={busy}
          accessibilityRole="button"
        >
          <Text style={s.saveText}>
            {editing ? 'Сохранить' : 'Добавить растение'}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFF9F8', padding: 20 },
  content: { flex: 1, position: 'relative', zIndex: 1 },
  label: { color: '#62575E', fontSize: 14, fontWeight: '600', marginBottom: 8, marginTop: 16 },
  input: {
    position: 'relative',
    minHeight: 54,
    width: '100%',
    backgroundColor: '#FFFFFF',
    color: '#191919',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E9DCE0',
    padding: 16,
    fontSize: 16,
  },
  error: { color: '#A32620', marginTop: 12 },
  save: {
    backgroundColor: '#191919',
    borderRadius: 28,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 24,
  },
  saveText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  disabled: { opacity: 0.5 },
});