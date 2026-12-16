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
      <Text style={s.label}>Название</Text>
      <TextInput
        style={s.input}
        value={name}
        onChangeText={setName}
        placeholder="Например, Фикус"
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
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#EDF3EE', padding: 20 },
  label: { color: '#4D6256', fontSize: 14, marginBottom: 6, marginTop: 12 },
  input: {
    backgroundColor: '#fff',
    color: '#17251D',
    borderRadius: 8,
    padding: 14,
    fontSize: 16,
  },
  error: { color: '#A32620', marginTop: 12 },
  save: {
    backgroundColor: '#17452F',
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 24,
  },
  saveText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  disabled: { opacity: 0.5 },
});