import { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { addPlant, daysLeft, today, water } from './src/plants';

const KEY = 'plants:v1';
const status = (n) =>
  n < 0 ? `Просрочено, дней: ${-n}` : n === 0 ? 'Пора полить' : `Полить через дней: ${n}`;

export default function App() {
  const [plants, setPlants] = useState(null); // null: ещё не загружено
  const [name, setName] = useState('');
  const [every, setEvery] = useState('3');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        const data = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(data)) throw new Error('bad data');
        setPlants(data);
      })
      // plants остаётся null, чтобы не затереть сохранённое
      .catch(() => setError('Не удалось прочитать данные. Перезапустите приложение.'));
  }, []);

  // Сначала запись, потом экран: интерфейс не показывает несохранённое.
  async function save(next) {
    setBusy(true);
    try {
      await AsyncStorage.setItem(KEY, JSON.stringify(next));
      setPlants(next);
      setError('');
      return true;
    } catch {
      setError('Не удалось сохранить. Попробуйте ещё раз.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function add() {
    const result = addPlant(plants, name, every);
    if (result.error) return setError(result.error);
    if (await save(result.plants)) setName('');
  }

  const off = busy || !plants;
  const now = today();

  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.screen}>
        <Text style={s.title}>Полить пора</Text>
        <TextInput style={s.input} value={name} onChangeText={setName}
          placeholder="Название растения" accessibilityLabel="Название растения" maxLength={40} />
        <View style={s.row}>
          <Text style={s.label}>Поливать раз в (дней)</Text>
          <TextInput style={[s.input, s.days]} value={every} onChangeText={setEvery}
            keyboardType="number-pad" accessibilityLabel="Интервал в днях" />
        </View>
        <Pressable style={s.add} onPress={add} disabled={off} accessibilityRole="button">
          <Text style={s.addText}>Добавить растение</Text>
        </Pressable>
        {!!error && <Text style={s.error} accessibilityRole="alert">{error}</Text>}
        <FlatList
          data={plants ?? []}
          keyExtractor={(p) => p.id}
          ListEmptyComponent={plants && <Text style={s.label}>Добавьте первое растение.</Text>}
          renderItem={({ item }) => {
            const left = daysLeft(item, now);
            return (
              <View style={s.item}>
                <View style={s.info}>
                  <Text style={s.name}>{item.name}</Text>
                  <Text style={left <= 0 ? s.due : s.label}>{status(left)}</Text>
                </View>
                {left < item.every && (
                  <Pressable style={s.water} disabled={off} accessibilityRole="button"
                    onPress={() => save(water(plants, item.id, now))}>
                    <Text style={s.addText}>Полил</Text>
                  </Pressable>
                )}
              </View>
            );
          }}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#EDF3EE', paddingHorizontal: 20 },
  title: { fontSize: 32, fontWeight: '800', color: '#17452F', marginVertical: 20 },
  input: { backgroundColor: '#fff', color: '#17251D', borderRadius: 8, padding: 14, fontSize: 16 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 10 },
  days: { width: 80, textAlign: 'center' },
  label: { color: '#4D6256', fontSize: 15 },
  add: { backgroundColor: '#17452F', borderRadius: 8, padding: 15, alignItems: 'center' },
  addText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  error: { color: '#A32620', marginTop: 10 },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderColor: '#C5D5C9' },
  info: { flex: 1 },
  name: { fontSize: 19, fontWeight: '600', color: '#17251D' },
  due: { color: '#8A4B00', fontSize: 15, fontWeight: '700' },
  water: { backgroundColor: '#1565A8', borderRadius: 24, paddingVertical: 12, paddingHorizontal: 22 },
});
