import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';

import { Card, EmptyState, Screen } from '@/components/pc/ui';
import { PetCareTheme } from '@/constants/petcare-theme';
import { formatDateTime } from '@/lib/date-utils';
import { subscribeSavedPosts, toggleSavedPost } from '@/lib/petcare-db';
import { useAuth } from '@/providers/auth-provider';
import { showAppDialog } from '@/lib/dialog';

export default function SavedTab() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [searchText, setSearchText] = useState('');
  const [sortMode, setSortMode] = useState('newest');

  useEffect(() => {
    if (!user?.uid) return undefined;
    return subscribeSavedPosts(
      user.uid,
      (items) => {
        setRows(items);
        setError('');
      },
      (err) => setError(err?.message || 'Kaydedilenler alinamadi.')
    );
  }, [user?.uid]);

  const handleUnsave = async (item) => {
    const postId = item.postId || item.id;
    if (!user?.uid || !postId || busyId) return;

    try {
      setBusyId(postId);
      await toggleSavedPost(postId, user.uid);
    } catch (err) {
      showAppDialog('Kaldirma hatasi', err?.message || 'Kayit kaldirilamadi.');
    } finally {
      setBusyId('');
    }
  };

  const filteredRows = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    let next = rows;

    if (q) {
      next = rows.filter((item) => {
        const owner = String(item.ownerName || '').toLowerCase();
        const caption = String(item.caption || '').toLowerCase();
        return owner.includes(q) || caption.includes(q);
      });
    }

    const toMs = (v) => {
      if (!v) return 0;
      if (typeof v === 'number') return v;
      if (v instanceof Date) return v.getTime();
      if (typeof v?.toDate === 'function') return v.toDate().getTime();
      if (typeof v?.seconds === 'number') return v.seconds * 1000;
      return 0;
    };

    next = [...next].sort((a, b) => {
      const aMs = toMs(a.createdAt);
      const bMs = toMs(b.createdAt);
      return sortMode === 'oldest' ? aMs - bMs : bMs - aMs;
    });

    return next;
  }, [rows, searchText, sortMode]);

  return (
    <Screen withAppHeader title="Kaydedilenler" subtitle="Daha sonra bakmak icin isaretledigin gonderiler" scroll={false}>
      {error ? (
        <Card style={styles.errorCard}>
          <View style={styles.errorRow}>
            <MaterialIcons name="error-outline" size={18} color={PetCareTheme.colors.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        </Card>
      ) : null}

      <Card style={styles.filterCard}>
        <View style={styles.searchWrap}>
          <MaterialIcons name="search" size={17} color="#6A879E" />
          <TextInput
            value={searchText}
            onChangeText={setSearchText}
            placeholder="Sahip adi veya aciklama ara"
            placeholderTextColor="#87A0B2"
            style={styles.searchInput}
          />
          {searchText ? (
            <Pressable onPress={() => setSearchText('')} style={({ pressed }) => [styles.clearBtn, pressed && { opacity: 0.8 }]}> 
              <MaterialIcons name="close" size={14} color="#5D7D95" />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.sortRow}>
          <Pressable
            onPress={() => setSortMode('newest')}
            style={({ pressed }) => [
              styles.sortChip,
              sortMode === 'newest' && styles.sortChipActive,
              pressed && { opacity: 0.9 },
            ]}>
            <Text style={[styles.sortChipText, sortMode === 'newest' && styles.sortChipTextActive]}>En yeni</Text>
          </Pressable>
          <Pressable
            onPress={() => setSortMode('oldest')}
            style={({ pressed }) => [
              styles.sortChip,
              sortMode === 'oldest' && styles.sortChipActive,
              pressed && { opacity: 0.9 },
            ]}>
            <Text style={[styles.sortChipText, sortMode === 'oldest' && styles.sortChipTextActive]}>En eski</Text>
          </Pressable>
          <Text style={styles.resultCount}>{filteredRows.length} sonuc</Text>
        </View>
      </Card>

      <FlatList
        data={filteredRows}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <Card style={styles.itemCard}>
            <View style={styles.itemRow}>
              <Pressable
                onPress={() => router.push(`/social/${item.postId || item.id}`)}
                style={styles.thumbWrap}>
                {item.imageUrl ? (
                  <Image source={{ uri: item.imageUrl }} style={styles.thumbImage} contentFit="cover" />
                ) : (
                  <View style={styles.thumbFallback}>
                    <MaterialIcons name="image-not-supported" size={18} color="#6D8BA3" />
                  </View>
                )}
              </Pressable>

              <View style={styles.itemMain}>
                <Text style={styles.ownerText} numberOfLines={1}>
                  {item.ownerName || 'PetCare kullanicisi'}
                </Text>
                <Text style={styles.captionText} numberOfLines={2}>
                  {item.caption || 'Aciklama yok'}
                </Text>
                <Text style={styles.metaText}>{formatDateTime(item.createdAt)}</Text>
              </View>
            </View>

            <View style={styles.actionRow}>
              <Pressable
                onPress={() => router.push(`/social/${item.postId || item.id}`)}
                style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.9 }]}>
                <MaterialIcons name="open-in-new" size={16} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Gonderiye Git</Text>
              </Pressable>

              <Pressable
                onPress={() => handleUnsave(item)}
                disabled={busyId === (item.postId || item.id)}
                style={({ pressed }) => [styles.secondaryBtn, pressed && { opacity: 0.9 }]}> 
                <MaterialIcons name="bookmark-remove" size={16} color="#2A5E86" />
                <Text style={styles.secondaryBtnText}>Kaldir</Text>
              </Pressable>
            </View>
          </Card>
        )}
        ListEmptyComponent={
          <EmptyState
            title="Kaydedilen gonderi bulunamadi"
            description={
              searchText.trim()
                ? 'Arama filtresini temizleyip tekrar deneyebilirsin.'
                : 'Sosyal akista yer isareti ikonuna dokunarak gonderi kaydedebilirsin.'
            }
          />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  filterCard: {
    gap: 10,
    padding: 12,
    borderColor: '#DFEAF3',
    backgroundColor: '#FBFDFF',
  },
  searchWrap: {
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D9E6F1',
    backgroundColor: '#F8FBFE',
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    color: '#2D577A',
    fontSize: 13,
    paddingVertical: 8,
  },
  clearBtn: {
    width: 24,
    height: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EBF3FA',
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sortChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D8E6F1',
    backgroundColor: '#F7FBFF',
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  sortChipActive: {
    borderColor: '#BCD8EE',
    backgroundColor: '#EAF4FD',
  },
  sortChipText: {
    color: '#5F7D95',
    fontSize: 12,
    fontWeight: '700',
  },
  sortChipTextActive: {
    color: '#2A618B',
  },
  resultCount: {
    marginLeft: 'auto',
    color: '#7B96AA',
    fontSize: 11,
    fontWeight: '700',
  },
  listContent: {
    gap: 10,
    paddingBottom: 20,
  },
  itemCard: {
    gap: 10,
  },
  itemRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  thumbWrap: {
    width: 74,
    height: 74,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#DCE8F2',
    backgroundColor: '#EFF5FA',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  thumbFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemMain: {
    flex: 1,
    gap: 3,
  },
  ownerText: {
    color: '#29577D',
    fontSize: 13,
    fontWeight: '800',
  },
  captionText: {
    color: '#45657E',
    fontSize: 12,
    lineHeight: 17,
  },
  metaText: {
    color: '#7D97AA',
    fontSize: 11,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  primaryBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#2C5F86',
    backgroundColor: '#2F6D9D',
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  secondaryBtn: {
    minWidth: 108,
    minHeight: 40,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#D8E6F1',
    backgroundColor: '#F7FBFF',
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  secondaryBtnText: {
    color: '#2A5E86',
    fontSize: 12,
    fontWeight: '700',
  },
  errorCard: {
    borderColor: '#F2D0D5',
    backgroundColor: '#FFF4F6',
  },
  errorRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
  },
  errorText: {
    flex: 1,
    color: PetCareTheme.colors.danger,
    fontSize: 12,
    lineHeight: 18,
  },
});

