import Background from '../ui/Background';
import RainAnimation from '../ui/RainAnimation';
import { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  daysLeft,
  lastWatered,
  removePlant,
  statusText,
  today,
  water,
} from '../plants';
import { loadPlants, savePlants } from '../storage';
import { cancelForPlant, rescheduleAll } from '../notifications';
import useLocalDate from '../useLocalDate';

export default function DetailScreen({ route, navigation }) {
  const { id } = route.params;
  const [plant, setPlant] = useState(null);
  const [plants, setPlants] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [rainTrigger, setRainTrigger] = useState(0);
  const now = useLocalDate();

  const reload = useCallback(async () => {
    try {
      const data = await loadPlants();
      setPlants(data);
      const found = data.find((p) => p.id === id);
      setPlant(found || null);
      setError('');
      if (!found) navigation.goBack();
    } catch {
      setError('Не удалось прочитать данные.');
    }
  }, [id, navigation]);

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
      const found = next.find((p) => p.id === id);
      setPlant(found || null);
      setError('');
      rescheduleAll(next).catch(() => {});
      return true;
    } catch {
      setError('Не удалось сохранить.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function onWater() {
    const next = water(plants, id, today());
    if (await persist(next)) setRainTrigger(prev => prev + 1);
  }

  function onDelete() {
    const doDelete = async () => {
      const next = removePlant(plants, id);
      if (!(await persist(next))) return;
      await cancelForPlant(id);
      navigation.goBack();
    };

    if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
      const ok = window.confirm(
        `Удалить «${plant?.name}»? Растение будет удалено безвозвратно.`
      );
      if (ok) doDelete();
      return;
    }

    // На iOS / Android — обычный Alert
    Alert.alert(
      'Удалить растение?',
      `«${plant?.name}» будет удалено безвозвратно.`,
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Удалить',
          style: 'destructive',
          onPress: doDelete,
        },
      ]
    );
  }

  if (!plant) {
    return (
      <View style={s.screen}>
        <Background />
        <Text style={s.label}>Загрузка…</Text>
      </View>
    );
  }

  const left = daysLeft(plant, now);
  const last = lastWatered(plant);
  const history = plant.history || [];

  return (
    <View style={s.screen}>
      <Background />
      <View style={s.header}>
        <Text style={s.name}>{plant.name}</Text>
        <Text style={left <= 0 ? s.due : s.status}>{statusText(left)}</Text>
        <Text style={s.meta}>
          Интервал: каждые {plant.every} дн.
          {last ? ` · последний полив: ${last}` : ' · ещё не поливали'}
        </Text>
      </View>

      {!!error && (
        <Text style={s.error} accessibilityRole="alert">{error}</Text>
      )}

      <View style={s.actions}>
        <Pressable
          style={[s.btnPrimary, busy && s.disabled]}
          disabled={busy}
          onPress={onWater}
          accessibilityRole="button"
        >
          <Text style={s.btnPrimaryText}>Полил</Text>
        </Pressable>
        <Pressable
          style={s.btnSecondary}
          onPress={() =>
            navigation.navigate('Form', {
              id: plant.id,
              name: plant.name,
              every: String(plant.every),
            })
          }
          accessibilityRole="button"
        >
          <Text style={s.btnSecondaryText}>Редактировать</Text>
        </Pressable>
        <Pressable style={[s.btnDanger, busy && s.disabled]} disabled={busy} onPress={onDelete} accessibilityRole="button">
          <Text style={s.btnDangerText}>Удалить</Text>
        </Pressable>
      </View>

      <Text style={s.section}>История поливов</Text>
      {history.length === 0 ? (
        <Text style={s.emptyHistory}>Пока нет отметок.</Text>
      ) : (
        <FlatList
          data={history}
          keyExtractor={(d, i) => `${d}-${i}`}
          renderItem={({ item, index }) => (
            <View style={s.historyRow}>
              <Text style={s.historyDate}>{item}</Text>
              {index === 0 && <Text style={s.badge}>последний</Text>}
            </View>
          )}
        />
      )}
      <RainAnimation trigger={rainTrigger} />
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFF9F8', padding: 16 },
  header: { marginBottom: 20, padding: 20, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.85)' },
  name: { fontSize: 28, fontWeight: '800', color: '#191919' },
  status: { fontSize: 16, color: '#62575E', marginTop: 4 },
  due: { fontSize: 16, color: '#9A462D', fontWeight: '700', marginTop: 4 },
  meta: { fontSize: 13, color: '#76696F', marginTop: 6 },
  error: { color: '#A32620', marginBottom: 8 },
  actions: { gap: 10, marginBottom: 24 },
  btnPrimary: {
    backgroundColor: '#191919',
    borderRadius: 28,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnPrimaryText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  btnSecondary: {
    backgroundColor: 'rgba(255,255,255,0.82)',
    borderRadius: 28,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#191919',
  },
  btnSecondaryText: { color: '#191919', fontWeight: '700', fontSize: 16 },
  btnDanger: {
    backgroundColor: 'rgba(255,255,255,0.82)',
    borderRadius: 28,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#A32620',
  },
  btnDangerText: { color: '#A32620', fontWeight: '700', fontSize: 16 },
  disabled: { opacity: 0.5 },
  section: { fontSize: 18, fontWeight: '700', color: '#191919', marginBottom: 8 },
  emptyHistory: { color: '#62575E', padding: 16, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.8)' },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginBottom: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.82)',
    borderWidth: 1,
    borderColor: '#E9DCE0',
  },
  historyDate: { fontSize: 16, color: '#191919', flex: 1 },
  badge: {
    fontSize: 12,
    color: '#191919',
    fontWeight: '600',
    backgroundColor: '#FCE4EB',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  label: { color: '#62575E' },
});
