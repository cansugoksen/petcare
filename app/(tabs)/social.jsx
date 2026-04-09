import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';

import { AuthGate } from '@/components/pc/auth-guard';
import { Button, Card, Screen } from '@/components/pc/ui';
import { PetCareTheme } from '@/constants/petcare-theme';
import { formatDateTime } from '@/lib/date-utils';
import { enqueueSocialOutboxAction, flushSocialOutbox } from '@/lib/social-outbox';
import {
  blockSocialUser,
  hideSocialPost,
  reportSocialPost,
  subscribeBlockedUsers,
  subscribeHiddenPosts,
  setPostLikeState,
  subscribePostLikeState,
  subscribeSocialFeed,
} from '@/lib/petcare-db';
import { useAuth } from '@/providers/auth-provider';
import { showAppDialog } from '@/lib/dialog';

const FILTERS = [
  { key: 'all', label: 'Tümü' },
  { key: 'new', label: 'Yeni' },
  { key: 'mine', label: 'Benim' },
  { key: 'popular', label: 'Popüler' },
];

const BASIC_BLOCKED_TERMS = ['escort', 'casino', 'betting', 'porn', 'adult'];

export default function SocialTab() {
  return (
    <AuthGate>
      <SocialTabContent />
    </AuthGate>
  );
}

function SocialTabContent() {
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const [posts, setPosts] = useState([]);
  const [error, setError] = useState(null);
  const [activeFilter, setActiveFilter] = useState('all');
  const [blockedUserIds, setBlockedUserIds] = useState([]);
  const [hiddenPostIds, setHiddenPostIds] = useState([]);

  useEffect(() => {
    const unsub = subscribeSocialFeed(
      (rows) => {
        setPosts(rows.slice(0, 60));
        setError(null);
      },
      (err) => setError(err)
    );
    return unsub;
  }, []);

  useEffect(() => {
    if (!user?.uid) {
      setBlockedUserIds([]);
      setHiddenPostIds([]);
      return undefined;
    }
    const unsubs = [
      subscribeBlockedUsers(user.uid, setBlockedUserIds, () => {}),
      subscribeHiddenPosts(user.uid, setHiddenPostIds, () => {}),
    ];
    return () => unsubs.forEach((fn) => fn?.());
  }, [user?.uid]);

  useEffect(() => {
    if (!user?.uid) return undefined;
    flushSocialOutbox(user.uid).catch(() => {});
    return undefined;
  }, [user?.uid]);

  const storyItems = useMemo(() => {
    const seen = new Set();
    const items = [];
    posts.forEach((post) => {
      const label = post.petName || post.ownerName || 'Topluluk';
      const key = `${post.ownerUid || 'owner'}:${label}`;
      if (seen.has(key)) return;
      seen.add(key);
      items.push({
        id: key,
        postId: post.id,
        label,
        subtitle: post.petName ? 'Pet' : 'Kullanıcı',
        imageUrl: post.imageUrl || null,
      });
    });
    return items.slice(0, 10);
  }, [posts]);
  const storyFeedItems = useMemo(() => [{ id: '__new', type: 'new' }, ...storyItems.map((item) => ({ ...item, type: 'story' }))], [storyItems]);

  const visiblePosts = useMemo(() => {
    const blockedSet = new Set(blockedUserIds);
    const hiddenSet = new Set(hiddenPostIds);
    const rows = posts.filter((post) => {
      if (hiddenSet.has(post.id)) return false;
      if (post.ownerUid && blockedSet.has(post.ownerUid)) return false;
      const caption = String(post.caption || '').toLowerCase();
      return !BASIC_BLOCKED_TERMS.some((term) => term && caption.includes(term));
    });
    if (activeFilter === 'mine') {
      return rows.filter((post) => post.ownerUid && user?.uid && post.ownerUid === user.uid);
    }
    if (activeFilter === 'popular') {
      return rows.sort((a, b) => (b.likeCount || 0) + (b.commentCount || 0) - ((a.likeCount || 0) + (a.commentCount || 0)));
    }
    return rows;
  }, [activeFilter, blockedUserIds, hiddenPostIds, posts, user?.uid]);

  const handleHidePost = async (post) => {
    if (!user?.uid || !post?.id) return;
    try {
      await hideSocialPost(user.uid, post.id, {
        ownerUid: post.ownerUid || null,
        caption: post.caption || '',
      });
      showAppDialog('Gizlendi', 'Bu gonderi artik akisinizda gosterilmeyecek.');
    } catch (err) {
      showAppDialog('Islem basarisiz', err?.message || 'Gonderi gizlenemedi.');
    }
  };

  const handleBlockUser = async (post) => {
    if (!user?.uid || !post?.ownerUid || post.ownerUid === user.uid) return;
    try {
      await blockSocialUser(user.uid, post.ownerUid, {
        ownerName: post.ownerName || null,
      });
      showAppDialog('Kullanici engellendi', 'Bu kullanicinin paylasimlari artik akisinizda gosterilmeyecek.');
    } catch (err) {
      showAppDialog('Islem basarisiz', err?.message || 'Kullanici engellenemedi.');
    }
  };

  const submitPostReport = async (post, reason) => {
    if (!user?.uid || !post?.id) return;
    try {
      await reportSocialPost(user.uid, post.id, {
        ownerUid: post.ownerUid || null,
        reason,
      });
      showAppDialog('Sikayet alindi', 'Paylasim inceleme listesine eklendi.');
    } catch (err) {
      showAppDialog('Sikayet gonderilemedi', err?.message || 'Lutfen tekrar deneyin.');
    }
  };

  const handleReportPost = (post) => {
    showAppDialog('Sikayet nedeni', 'Bu paylasim neden sorunlu?', [
      { text: 'Iptal', style: 'cancel' },
      { text: 'Spam', onPress: () => submitPostReport(post, 'spam') },
      { text: 'Siddet', onPress: () => submitPostReport(post, 'violence') },
      { text: 'Nefret', onPress: () => submitPostReport(post, 'hate') },
      { text: 'Diger', onPress: () => submitPostReport(post, 'other') },
    ]);
  };

  const handleOpenPostActions = (post) => {
    const isOwnPost = !!(user?.uid && post?.ownerUid && post.ownerUid === user.uid);
    const actions = [
      { text: 'Iptal', style: 'cancel' },
      { text: 'Sikayet et', onPress: () => handleReportPost(post) },
      { text: 'Gonderiyi gizle', onPress: () => handleHidePost(post) },
    ];
    if (!isOwnPost) {
      actions.splice(2, 0, { text: 'Kullaniciyi engelle', style: 'destructive', onPress: () => handleBlockUser(post) });
    }
    showAppDialog('Paylasim secenekleri', undefined, actions);
  };

  const featuredPost = visiblePosts[0] || null;
  const feedPosts = visiblePosts.slice(featuredPost ? 1 : 0);
  const mediaWidth = Math.max(220, width - 68);
  const mediaHeights = useMemo(
    () => ({
      default: Math.round(mediaWidth * 0.86),
      compact: Math.round(mediaWidth * 0.74),
      featured: Math.round(mediaWidth * 0.95),
    }),
    [mediaWidth]
  );

  const listHeader = (
    <View style={styles.listHeaderStack}>
      <Card style={styles.composerCard}>
        <View style={styles.composerTopRow}>
          <Pressable
            onPress={() => router.push('/social/new')}
            accessibilityRole="button"
            accessibilityLabel="Yeni paylaşım oluştur"
            hitSlop={8}
            style={({ pressed }) => [styles.composerInputFake, pressed && { opacity: 0.9 }]}>
            <View style={styles.composerAvatarFake}>
              <MaterialIcons name="pets" size={16} color="#2B6089" />
            </View>
            <Text style={styles.composerPlaceholder}>Bugün petinizle ilgili bir şey paylaşın...</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/social/new')}
            accessibilityRole="button"
            accessibilityLabel="Paylaşım oluştur"
            hitSlop={8}
            style={({ pressed }) => [styles.composeFab, pressed && { opacity: 0.88 }]}>
            <MaterialIcons name="add" size={20} color="#FFFFFF" />
          </Pressable>
        </View>
        <View style={styles.composerFooter}>
          <Text style={styles.composerFooterText}>Metin odaklı gönderi paylaşabilirsiniz.</Text>
        </View>
      </Card>

      <View style={styles.storiesSection}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Hikâyeler</Text>
          <Pressable
            onPress={() => {
              if (storyItems[0]?.postId) {
                router.push(`/social/${storyItems[0].postId}`);
                return;
              }
              setActiveFilter('all');
            }}
            accessibilityRole="button"
            accessibilityLabel="Tüm hikayeleri gör"
            hitSlop={8}>
            <Text style={styles.sectionLink}>Tümünü Gör</Text>
          </Pressable>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.storyRowWrap}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled>
          {storyFeedItems.map((item) =>
            item.type === 'new' ? (
              <StoryBubbleNew key={item.id} onPress={() => router.push('/social/new')} />
            ) : (
              <StoryBubble key={item.id} item={item} onPress={() => (item.postId ? router.push(`/social/${item.postId}`) : null)} />
            )
          )}
        </ScrollView>
      </View>

      <View style={styles.filtersSection}>
        <View style={styles.filterRow}>
          {FILTERS.map((filter) => (
            <Pressable
              key={filter.key}
              onPress={() => setActiveFilter(filter.key)}
              accessibilityRole="button"
              accessibilityLabel={`Filtre: ${filter.label}`}
              hitSlop={6}
              style={({ pressed }) => [styles.filterPill, activeFilter === filter.key && styles.filterPillActive, pressed && { opacity: 0.88 }]}> 
              <Text style={[styles.filterPillText, activeFilter === filter.key && styles.filterPillTextActive]}>{filter.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {error ? (
        <Card style={styles.errorCard}>
          <View style={styles.errorRow}>
            <MaterialIcons name="error-outline" size={18} color={PetCareTheme.colors.danger} />
            <Text style={styles.errorText}>Paylaşımlar alınamadı: {error.message}</Text>
          </View>
        </Card>
      ) : null}

      {featuredPost ? (
        <FeaturedPostCard
          post={featuredPost}
          currentUid={user?.uid}
          onOpenActions={handleOpenPostActions}
          mediaHeights={mediaHeights}
        />
      ) : null}
    </View>
  );

  return (
    <Screen
      withAppHeader
      title="Sosyal"
      scroll={false}
      contentStyle={styles.screenContent}
    >
      <FlatList
        style={styles.feedList}
        data={feedPosts}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <SocialPostCard
            post={item}
            currentUid={user?.uid}
            compact
            onOpenActions={handleOpenPostActions}
            mediaHeights={mediaHeights}
          />
        )}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          visiblePosts.length === 0 ? (
            <Card style={styles.emptyCard}>
              <View style={styles.emptyBadge}>
                <MaterialIcons name="diversity-3" size={28} color="#4E7A9E" />
              </View>
              <Text style={styles.emptyTitle}>Henüz paylaşım yok</Text>
              <Text style={styles.emptyText}>Topluluk akışını başlatmak için ilk gönderiyi siz oluşturabilirsiniz.</Text>
              <Button title="Paylaşım Oluştur" onPress={() => router.push('/social/new')} />
            </Card>
          ) : null
        }
        contentContainerStyle={styles.feedListContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={5}
        maxToRenderPerBatch={8}
        windowSize={7}
        updateCellsBatchingPeriod={50}
        removeClippedSubviews={false}
      />
    </Screen>
  );
}

function StoryBubbleNew({ onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Yeni hikaye veya paylaşım oluştur"
      hitSlop={8}
      style={({ pressed }) => [styles.storyBubbleWrap, pressed && { opacity: 0.88 }]}>
      <View style={[styles.storyRing, styles.storyRingNew]}>
        <View style={[styles.storyInner, styles.storyInnerNew]}>
          <MaterialIcons name="add" size={20} color="#2C5E86" />
        </View>
      </View>
      <Text style={styles.storyLabel} numberOfLines={1}>Yeni</Text>
      <Text style={styles.storySub} numberOfLines={1}>Paylaş</Text>
    </Pressable>
  );
}

function StoryBubble({ item, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.label} hikaye detayı`}
      hitSlop={8}
      style={({ pressed }) => [styles.storyBubbleWrap, pressed && { opacity: 0.88 }]}>
      <View style={styles.storyRing}>
        <View style={styles.storyInner}>
          {item.imageUrl ? <Image source={{ uri: item.imageUrl }} style={styles.storyImage} contentFit="cover" /> : <MaterialIcons name="pets" size={18} color="#3D6B93" />}
        </View>
      </View>
      <Text style={styles.storyLabel} numberOfLines={1}>{item.label}</Text>
      <Text style={styles.storySub} numberOfLines={1}>{item.subtitle}</Text>
    </Pressable>
  );
}

function FeaturedPostCard({ post, currentUid, onOpenActions, mediaHeights }) {
  return (
    <SocialPostCard
      post={post}
      currentUid={currentUid}
      featured
      onOpenActions={onOpenActions}
      mediaHeights={mediaHeights}
    />
  );
}

function SocialPostCard({ post, currentUid, compact = false, featured = false, onOpenActions, mediaHeights }) {
  const [liked, setLiked] = useState(false);
  const [likeBusy, setLikeBusy] = useState(false);

  useEffect(() => {
    if (!currentUid) return undefined;
    return subscribePostLikeState(post.id, currentUid, setLiked, () => {});
  }, [post.id, currentUid]);

  const handleToggleLike = async () => {
    if (!currentUid || likeBusy) return;
    const desiredLiked = !liked;
    setLiked(desiredLiked);
    try {
      setLikeBusy(true);
      await setPostLikeState(post.id, currentUid, desiredLiked);
    } catch (err) {
      const queued = await enqueueSocialOutboxAction({
        type: 'set_like',
        uid: currentUid,
        postId: post.id,
        desiredLiked,
      });
      if (queued) {
        showAppDialog('Çevrimdışı işlem', 'Beğeni işlemi kuyruğa alındı. İnternet gelince senkronlanacak.');
      } else {
        setLiked(!desiredLiked);
        showAppDialog('Beğeni hatası', err.message);
      }
    } finally {
      setLikeBusy(false);
    }
  };

  const ownerName = post.ownerName || 'PetCare Kullanıcısı';

  const mediaHeight = featured
    ? mediaHeights?.featured || 260
    : compact
      ? mediaHeights?.compact || 188
      : mediaHeights?.default || 226;

  return (
    <Card style={[styles.postCard, featured && styles.postCardFeatured, compact && styles.postCardCompact]}>
      <Pressable
        onPress={() => router.push(`/social/${post.id}`)}
        accessibilityRole="button"
        accessibilityLabel={`${ownerName} paylaşım detayını aç`}
        hitSlop={6}
        style={({ pressed }) => [styles.postPressArea, pressed && { opacity: 0.97 }]}>
        <View style={styles.postHeader}>
          <View style={styles.avatarWrap}>
            <View style={styles.avatarGlow} />
            <View style={styles.avatarInner}>
              <MaterialIcons name="pets" size={17} color="#2D638F" />
            </View>
          </View>

          <View style={{ flex: 1 }}>
            <View style={styles.ownerRow}>
              <Text style={styles.ownerName} numberOfLines={1}>{ownerName}</Text>
              {post.petName ? (
                <View style={styles.petChip}>
                  <MaterialIcons name="pets" size={12} color="#4E7BA0" />
                  <Text style={styles.petChipText} numberOfLines={1}>{post.petName}</Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.postMeta}>{formatDateTime(post.createdAt)}</Text>
          </View>

          <Pressable
            onPress={() => onOpenActions?.(post)}
            accessibilityRole="button"
            accessibilityLabel="Paylaşım seçenekleri"
            hitSlop={8}
            style={({ pressed }) => [styles.menuBtn, pressed && { opacity: 0.85 }]}>
            <MaterialIcons name="more-horiz" size={18} color="#6E8EA5" />
          </Pressable>
        </View>

        {post.imageUrl ? (
          <View style={styles.imageShell}>
            <Image
              source={{ uri: post.imageUrl }}
              style={[
                styles.postImage,
                { height: mediaHeight },
                compact && styles.postImageCompact,
                featured && styles.postImageFeatured,
              ]}
              contentFit="cover"
            />
          </View>
        ) : (
          <View style={[styles.imagePlaceholder, compact && styles.imagePlaceholderCompact, featured && styles.imagePlaceholderFeatured]}>
            <View style={styles.imagePlaceholderGlowA} />
            <View style={styles.imagePlaceholderGlowB} />
            <View style={styles.imagePlaceholderIcon}>
              <MaterialIcons name="image-not-supported" size={22} color="#7191A9" />
            </View>
            <Text style={styles.imagePlaceholderTitle}>Fotoğraf yok</Text>
            <Text style={styles.imagePlaceholderText}>Bu gönderi şimdilik metin odaklı paylaşıldı.</Text>
          </View>
        )}

        <View style={styles.postBody}>
          {post.caption ? <Text style={[styles.caption, featured && styles.captionFeatured]}>{post.caption}</Text> : null}
          <View style={styles.metaStatsRow}>
            <MetaStat icon="favorite" value={post.likeCount || 0} label="beğeni" tone="rose" />
            <MetaStat icon="chat-bubble-outline" value={post.commentCount || 0} label="yorum" tone="sky" />
          </View>
        </View>
      </Pressable>

      <View style={styles.actionsRow}>
        <Pressable
          onPress={handleToggleLike}
          accessibilityRole="button"
          accessibilityLabel={liked ? 'Beğeniyi kaldır' : 'Beğen'}
          hitSlop={8}
          style={({ pressed }) => [styles.actionBtn, styles.primaryActionBtn, liked && styles.primaryActionBtnLiked, pressed && { opacity: 0.9 }]}>
          <MaterialIcons name={liked ? 'favorite' : 'favorite-border'} size={18} color={liked ? '#C63A48' : '#2C5E86'} />
          <Text style={[styles.actionText, liked && styles.actionTextLiked]}>{liked ? 'Beğenildi' : 'Beğen'}</Text>
        </Pressable>

        <Pressable
          onPress={() => router.push(`/social/${post.id}`)}
          accessibilityRole="button"
          accessibilityLabel="Yorumları aç"
          hitSlop={8}
          style={({ pressed }) => [styles.actionBtn, styles.secondaryActionBtn, pressed && { opacity: 0.9 }]}>
          <MaterialIcons name="chat-bubble-outline" size={18} color="#2C5E86" />
          <Text style={styles.actionText}>Yorumlar</Text>
        </Pressable>
      </View>
    </Card>
  );
}

function MetaStat({ icon, value, label, tone = 'sky' }) {
  const palette = metaStatTones[tone] || metaStatTones.sky;
  return (
    <View style={[styles.metaStatPill, { backgroundColor: palette.bg, borderColor: palette.border }]}> 
      <MaterialIcons name={icon} size={13} color={palette.icon} />
      <Text style={[styles.metaStatText, { color: palette.text }]}>{value} {label}</Text>
    </View>
  );
}

const metaStatTones = {
  sky: { bg: '#F2F8F4', border: '#DCE9E0', icon: '#4F7C6F', text: '#547B71' },
  rose: { bg: '#FFF6F1', border: '#F1DED2', icon: '#B97A4C', text: '#996A49' },
};

const styles = StyleSheet.create({
  screenContent: {
    flex: 1,
    minHeight: 0,
    paddingBottom: 0,
    gap: 0,
  },
  feedList: {
    flex: 1,
    minHeight: 0,
  },
  feedListContent: {
    flexGrow: 1,
    gap: 14,
    paddingBottom: 132,
  },
  listHeaderStack: {
    gap: 14,
  },
  composerCard: {
    gap: 10,
    borderColor: '#DDE8DF',
  },
  composerTopRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  composerInputFake: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#D8E6DC',
    backgroundColor: '#FBFDFC',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 8,
  },
  composerAvatarFake: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: '#E8F3EC',
    borderWidth: 1,
    borderColor: '#D5E7DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  composerPlaceholder: {
    color: '#617D74',
    fontSize: 12,
    flex: 1,
  },
  composeFab: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: PetCareTheme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  composerFooter: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  composerFooterText: {
    color: '#6D867D',
    fontSize: 11,
    fontWeight: '600',
  },
  storiesSection: {
    gap: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: '#215443',
    fontSize: 14,
    fontWeight: '800',
  },
  sectionLink: {
    color: PetCareTheme.colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  storyRowWrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingRight: 6,
  },
  storyBubbleWrap: {
    width: 68,
    alignItems: 'center',
    gap: 4,
  },
  storyRing: {
    width: 62,
    height: 62,
    borderRadius: 31,
    padding: 2,
    backgroundColor: '#E5F0E9',
    borderWidth: 1,
    borderColor: '#D4E5DB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyRingNew: {
    backgroundColor: '#FBEFE0',
    borderColor: '#F1DEC1',
  },
  storyInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FBFDFB',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#DFE9E1',
    overflow: 'hidden',
  },
  storyInnerNew: {
    backgroundColor: '#F2F8FD',
  },
  storyImage: {
    width: '100%',
    height: '100%',
    backgroundColor: '#EDF3F8',
  },
  storyLabel: {
    color: '#305C4E',
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
  storySub: {
    color: '#708A81',
    fontSize: 10,
    textAlign: 'center',
  },
  filtersSection: {
    gap: 8,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  filterPill: {
    borderWidth: 1,
    borderColor: '#D9E7DE',
    backgroundColor: '#FBFDFC',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  filterPillActive: {
    backgroundColor: '#E8F4EE',
    borderColor: '#CBE3D6',
  },
  filterPillText: {
    color: '#648177',
    fontSize: 12,
    fontWeight: '600',
  },
  filterPillTextActive: {
    color: '#215946',
  },
  errorCard: {
    borderColor: '#F2D0D5',
    backgroundColor: '#FFF4F6',
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  errorText: {
    flex: 1,
    color: PetCareTheme.colors.danger,
    lineHeight: 18,
  },
  emptyCard: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 18,
  },
  emptyBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: '#D8E7F4',
    backgroundColor: '#ECF4FC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    color: '#2C5D84',
    fontSize: 16,
    fontWeight: '700',
  },
  emptyText: {
    color: '#6E8EA7',
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  postCard: {
    gap: 10,
    borderRadius: 18,
    borderColor: '#E0EAF3',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  postCardFeatured: {
    borderColor: '#D4E6F8',
    backgroundColor: '#FBFDFF',
  },
  postCardCompact: {
    gap: 8,
  },
  postPressArea: {
    gap: 10,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarWrap: {
    width: 38,
    height: 38,
    borderRadius: 14,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarGlow: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 14,
    backgroundColor: '#E7F2FD',
    borderWidth: 1,
    borderColor: '#D3E5F6',
  },
  avatarInner: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: '#F6FBFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E0EDF8',
  },
  ownerRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  ownerName: {
    color: '#214F73',
    fontWeight: '700',
    fontSize: 14,
    flexShrink: 1,
  },
  petChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EDF5FD',
    borderWidth: 1,
    borderColor: '#D9E8F5',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    maxWidth: '100%',
  },
  petChipText: {
    color: '#4E7AA0',
    fontSize: 11,
    fontWeight: '700',
  },
  postMeta: {
    color: '#6F8EA7',
    fontSize: 12,
    marginTop: 1,
  },
  menuBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F4F8FB',
    borderWidth: 1,
    borderColor: '#E2EBF2',
  },
  imageShell: {
    width: '100%',
    alignSelf: 'stretch',
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#DFE9F2',
    backgroundColor: '#F4F8FB',
  },
  postImage: {
    width: '100%',
    minHeight: 170,
    backgroundColor: '#EEF3F7',
  },
  postImageCompact: {
    minHeight: 154,
  },
  postImageFeatured: {
    minHeight: 190,
  },
  imagePlaceholder: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DFE9F2',
    backgroundColor: '#F8FBFE',
    minHeight: 150,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    position: 'relative',
    overflow: 'hidden',
  },
  imagePlaceholderCompact: {
    minHeight: 130,
  },
  imagePlaceholderFeatured: {
    minHeight: 180,
  },
  imagePlaceholderGlowA: {
    position: 'absolute',
    top: -14,
    right: -10,
    width: 84,
    height: 84,
    borderRadius: 999,
    backgroundColor: 'rgba(120, 186, 246, 0.12)',
  },
  imagePlaceholderGlowB: {
    position: 'absolute',
    bottom: -18,
    left: -8,
    width: 72,
    height: 72,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 165, 188, 0.10)',
  },
  imagePlaceholderIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ECF4FB',
    borderWidth: 1,
    borderColor: '#DCEAF5',
  },
  imagePlaceholderTitle: {
    color: '#2B5A7F',
    fontSize: 13,
    fontWeight: '700',
  },
  imagePlaceholderText: {
    color: '#6F8EA7',
    fontSize: 12,
    textAlign: 'center',
  },
  postBody: {
    gap: 8,
  },
  caption: {
    color: PetCareTheme.colors.text,
    lineHeight: 19,
    fontSize: 13,
  },
  captionFeatured: {
    fontSize: 14,
    lineHeight: 20,
  },
  metaStatsRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  metaStatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  metaStatText: {
    fontSize: 11,
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  primaryActionBtn: {
    backgroundColor: '#F3F9FF',
    borderColor: '#D9E8F6',
  },
  primaryActionBtnLiked: {
    backgroundColor: '#FFF3F5',
    borderColor: '#F0D2D9',
  },
  secondaryActionBtn: {
    backgroundColor: '#F7FBFF',
    borderColor: '#DCEAF8',
  },
  actionText: {
    color: '#2C5E86',
    fontSize: 12,
    fontWeight: '700',
  },
  actionTextLiked: {
    color: '#B83C4D',
  },
});
