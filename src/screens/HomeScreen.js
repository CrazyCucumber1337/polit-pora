import { useCallback, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  daysLeft,
  filterAndSort,
  statusText,
  today,
  water,
} from '../plants';
import { loadPlants, savePlants } from '../storage';
import { rescheduleAll } from '../notifications';

export default function HomeScreen({ navigation }) {
  const [plants, setPlants] = useState([]);
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('urgency');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    try {
      const data = await loadPlants();
      setPlants(data);
      setError('');
      rescheduleAll(data).catch(() => {});
    } catch {
      setError('Не удалось прочитать данные.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  async function persist(next) {
    setBusy(true);
    try {
      await savePlants(next);
      setPlants(next);
      setError('');
      rescheduleAll(next).catch(() => {});
      return true;
    } catch {
      setError('Не удалось сохранить. Попробуйте ещё раз.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function onWater(id) {
    const next = water(plants, id, today());
    await persist(next);
  }

  const now = today();
  const visible = filterAndSort(plants, filter, sort, now);

  return (
    <View style={s.screen}>
      <View style={s.toolbar}>
        <View style={s.chips}>
          <Chip label="Все" active={filter === 'all'} onPress={() => setFilter('all')} />
          <Chip label="Пора полить" active={filter === 'due'} onPress={() => setFilter('due')} />
        </View>
        <View style={s.chips}>
          <Chip label="По сроку" active={sort === 'urgency'} onPress={() => setSort('urgency')} />
          <Chip label="А–Я" active={sort === 'name'} onPress={() => setSort('name')} />
        </View>
      </View>

      {!!error && (
        <Text style={s.error} accessibilityRole="alert">{error}</Text>
      )}

      <FlatList
        data={visible}
        keyExtractor={(p) => p.id}
        contentContainerStyle={visible.length === 0 && s.emptyContainer}
        ListEmptyComponent={
          <Text style={s.empty}>
            {filter === 'due'
              ? 'Нет растений, которые пора полить.'
              : 'Добавьте первое растение.'}
          </Text>
        }
        renderItem={({ item }) => {
          const left = daysLeft(item, now);
          return (
            <Pressable
              style={s.item}
              onPress={() => navigation.navigate('Detail', { id: item.id })}
              accessibilityRole="button"
            >
              <View style={s.info}>
                <Text style={s.name}>{item.name}</Text>
                <Text style={left <= 0 ? s.due : s.label}>{statusText(left)}</Text>
                <Text style={s.meta}>
                  каждые {item.every} дн.
                  {item.history?.length ? ` · поливов: ${item.history.length}` : ''}
                </Text>
              </View>
              {left <= item.every && (
                <Pressable
                  style={[s.water, busy && s.disabled]}
                  disabled={busy}
                  onPress={() => onWater(item.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Полил ${item.name}`}
                >
                  <Text style={s.waterText}>Полил</Text>
                </Pressable>
              )}
            </Pressable>
          );
        }}
      />

      <Pressable
        style={s.fab}
        onPress={() => navigation.navigate('Form', {})}
        accessibilityRole="button"
        accessibilityLabel="Добавить растение"
      >
        <Text style={s.fabText}>＋ Добавить</Text>
      </Pressable>
    </View>
  );
}

function Chip({ label, active, onPress }) {
  return (
    <Pressable
      style={[s.chip, active && s.chipActive]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
    >
      <Text style={[s.chipText, active && s.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#EDF3EE' },
  toolbar: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4, gap: 8 },
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#C5D5C9',
  },
  chipActive: { backgroundColor: '#17452F', borderColor: '#17452F' },
  chipText: { color: '#4D6256', fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: '#fff' },
  error: { color: '#A32620', marginHorizontal: 16, marginTop: 8 },
  emptyContainer: { flexGrow: 1, justifyContent: 'center' },
  empty: { textAlign: 'center', color: '#4D6256', fontSize: 16 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderColor: '#C5D5C9',
    backgroundColor: '#EDF3EE',
  },
  info: { flex: 1 },
  name: { fontSize: 18, fontWeight: '600', color: '#17251D' },
  label: { color: '#4D6256', fontSize: 14, marginTop: 2 },
  due: { color: '#8A4B00', fontSize: 14, fontWeight: '700', marginTop: 2 },
  meta: { color: '#7A8F80', fontSize: 12, marginTop: 2 },
  water: {
    backgroundColor: '#1565A8',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  waterText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  disabled: { opacity: 0.5 },
  fab: {
    margin: 16,
    backgroundColor: '#17452F',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  fabText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});