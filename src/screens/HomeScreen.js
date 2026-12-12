import Background from '../ui/Background';
import { useCallback, useEffect, useState } from 'react';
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
import { requestNotificationPermissionOnce, rescheduleAll } from '../notifications';
import useLocalDate from '../useLocalDate';

import RainAnimation from '../ui/RainAnimation';

export default function HomeScreen({ navigation }) {
  const [plants, setPlants] = useState([]);
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('urgency');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [rainTrigger, setRainTrigger] = useState(0);
  const now = useLocalDate();

  useEffect(() => {
    requestNotificationPermissionOnce()
      .then(async (granted) => {
        if (granted) await rescheduleAll(await loadPlants());
      })
      .catch(() => {});
  }, []);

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
    if (await persist(next)) setRainTrigger(prev => prev + 1);
  }

  const visible = filterAndSort(plants, filter, sort, now);

  return (
    <View style={s.screen}>
      <Background />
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
                  onPress={(event) => {
                    event.stopPropagation();
                    onWater(item.id);
                  }}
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
      <RainAnimation trigger={rainTrigger} />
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
  screen: { flex: 1, backgroundColor: '#FFF9F8' },
  toolbar: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 14, gap: 10 },
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: {
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 24,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E9DCE0',
  },
  chipActive: { backgroundColor: '#191919', borderColor: '#191919' },
  chipText: { color: '#62575E', fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: '#fff' },
  error: { color: '#A32620', marginHorizontal: 16, marginTop: 8 },
  emptyContainer: { flexGrow: 1, justifyContent: 'center' },
  empty: { marginHorizontal: 24, padding: 24, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.75)', textAlign: 'center', color: '#62575E', fontSize: 16 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E9DCE0',
    backgroundColor: 'rgba(255,255,255,0.86)',
    gap: 12,
  },
  info: { flex: 1, minWidth: 0 },
  name: { fontSize: 19, fontWeight: '700', color: '#191919' },
  label: { color: '#62575E', fontSize: 14, marginTop: 2 },
  due: { color: '#9A462D', fontSize: 14, fontWeight: '700', marginTop: 2 },
  meta: { color: '#76696F', fontSize: 12, marginTop: 2 },
  water: {
    backgroundColor: '#191919',
    borderRadius: 24,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  waterText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  disabled: { opacity: 0.5 },
  fab: {
    margin: 16,
    backgroundColor: '#191919',
    borderRadius: 28,
    paddingVertical: 16,
    alignItems: 'center',
  },
  fabText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
