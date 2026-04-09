import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, FlatList, KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useLocalSearchParams } from 'expo-router';

import { AuthGate } from '@/components/pc/auth-guard';
import { Button, Card, Field, Screen } from '@/components/pc/ui';
import { PetCareTheme } from '@/constants/petcare-theme';
import { formatDateTime } from '@/lib/date-utils';
import { enqueueSocialOutboxAction, flushSocialOutbox } from '@/lib/social-outbox';
import {
  blockSocialUser,
  createPostComment,
  hideSocialPost,
  reportSocialPost,
  setPostLikeState,
  subscribePostComments,
  subscribePostLikeState,
  subscribeSavedPostState,
  subscribeSocialPost,
  toggleSavedPost,
} from '@/lib/petcare-db';
import { useAuth } from '@/providers/auth-provider';
import { showAppDialog } from '@/lib/dialog';

export default function SocialPostDetailRoute() {
  return (
    <AuthGate>
      <SocialPostDetailScreen />
    </AuthGate>
  );
}

function SocialPostDetailScreen() {
  const { postId } = useLocalSearchParams();
  const id = String(postId || '');
  const { user } = useAuth();

  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [commentText, setCommentText] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);
  const [likeBusy, setLikeBusy] = useState(false);
  const [saveBusy, setSaveBusy] = useState(false);
  const [commentsSheetVisible, setCommentsSheetVisible] = useState(false);
  const [sheetMode, setSheetMode] = useState('half');

  const lastTapRef = useRef(0);
  const singleTapTimeoutRef = useRef(null);
  const heartScale = useRef(new Animated.Value(0.6)).current;
  const heartOpacity = useRef(new Animated.Value(0)).current;
  const sheetTranslateY = useRef(new Animated.Value(0)).current;
  const sheetDragStartY = useRef(0);

  const SHEET_FULL_Y = 0;
  const SHEET_HALF_Y = 180;
  const SHEET_CLOSE_Y = 420;

  const animateSheetTo = (toValue, done) => {
    Animated.spring(sheetTranslateY, {
      toValue,
      useNativeDriver: true,
      bounciness: 4,
      speed: 16,
    }).start(done);
  };

  const snapSheetTo = (mode) => {
    if (mode === 'full') {
      setSheetMode('full');
      animateSheetTo(SHEET_FULL_Y);
      return;
    }
    setSheetMode('half');
    animateSheetTo(SHEET_HALF_Y);
  };

  const toggleSheetMode = () => {
    snapSheetTo(sheetMode === 'full' ? 'half' : 'full');
  };

  const openCommentsSheet = () => {
    sheetTranslateY.setValue(SHEET_CLOSE_Y);
    setSheetMode('half');
    setCommentsSheetVisible(true);
  };

  const closeCommentsSheet = () => {
    Animated.timing(sheetTranslateY, {
      toValue: SHEET_CLOSE_Y,
      duration: 180,
      useNativeDriver: true,
    }).start(() => setCommentsSheetVisible(false));
  };

  const sheetPanResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dy) > 4 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
      onPanResponderGrant: () => {
        sheetTranslateY.stopAnimation((value) => {
          sheetDragStartY.current = value;
        });
      },
      onPanResponderMove: (_, gesture) => {
        const next = Math.max(SHEET_FULL_Y, Math.min(SHEET_CLOSE_Y, sheetDragStartY.current + gesture.dy));
        sheetTranslateY.setValue(next);
      },
      onPanResponderRelease: (_, gesture) => {
        const endY = Math.max(SHEET_FULL_Y, Math.min(SHEET_CLOSE_Y, sheetDragStartY.current + gesture.dy));
        if (endY > 300 || gesture.vy > 1.15) {
          closeCommentsSheet();
          return;
        }
        if (endY > 95 || gesture.vy > 0.35) {
          snapSheetTo('half');
          return;
        }
        snapSheetTo('full');
      },
      onPanResponderTerminate: () => snapSheetTo(sheetMode),
    })
  ).current;

  useEffect(() => {
    if (!id) {
      setError('Gönderi bulunamadı.');
      setLoading(false);
      return undefined;
    }

    return subscribeSocialPost(
      id,
      (row) => {
        setPost(row);
        setLoading(false);
        setError(row ? '' : 'Gönderi bulunamadı.');
      },
      (err) => {
        setError(err.message || 'Gönderi alınamadı.');
        setLoading(false);
      }
    );
  }, [id]);

  useEffect(() => {
    if (!id) return undefined;
    return subscribePostComments(id, setComments, () => {});
  }, [id]);

  useEffect(() => {
    if (!id || !user?.uid) {
      setLiked(false);
      return undefined;
    }
    return subscribePostLikeState(id, user.uid, setLiked, () => {});
  }, [id, user?.uid]);

  useEffect(() => {
    if (!id || !user?.uid) {
      setSaved(false);
      return undefined;
    }
    return subscribeSavedPostState(id, user.uid, setSaved, () => {});
  }, [id, user?.uid]);

  useEffect(() => {
    return () => {
      if (singleTapTimeoutRef.current) {
        clearTimeout(singleTapTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!user?.uid) return undefined;
    flushSocialOutbox(user.uid).catch(() => {});
    return undefined;
  }, [user?.uid]);

  useEffect(() => {
    if (!commentsSheetVisible) return;
    setSheetMode('half');
    Animated.spring(sheetTranslateY, {
      toValue: SHEET_HALF_Y,
      useNativeDriver: true,
      bounciness: 4,
      speed: 16,
    }).start();
  }, [commentsSheetVisible, sheetTranslateY]);

  const subtitle = useMemo(() => {
    if (loading) return 'Yükleniyor...';
    return `${comments.length} yorum`;
  }, [loading, comments.length]);
  const hasVideo = useMemo(() => Boolean(post?.mediaType === 'video' || post?.videoUrl || post?.videoPath), [post]);
  const mediaPreviewUri = post?.imageUrl || post?.videoThumbnailUrl || post?.thumbnailUrl || null;

  const handleToggleLike = async () => {
    if (!user?.uid || !id || !post || likeBusy) return;
    const desiredLiked = !liked;
    setLiked(desiredLiked);

    try {
      setLikeBusy(true);
      await setPostLikeState(id, user.uid, desiredLiked);
    } catch (err) {
      const queued = await enqueueSocialOutboxAction({
        type: 'set_like',
        uid: user.uid,
        postId: id,
        desiredLiked,
      });
      if (queued) {
        showAppDialog('Cevrimdisi islem', 'Begeni islemi kuyruga alindi. Internet gelince senkronlanacak.');
      } else {
        setLiked(!desiredLiked);
        showAppDialog('Beğeni hatası', err.message);
      }
    } finally {
      setLikeBusy(false);
    }
  };

  const handleSendComment = async () => {
    if (!user?.uid || !id || !post || commentBusy) return;

    const text = commentText.trim();
    if (!text) {
      showAppDialog('Yorum gerekli', 'Lütfen yorum alanını doldurun.');
      return;
    }

    try {
      setCommentBusy(true);
      const clientId = `${user.uid}_${Date.now()}`;
      await createPostComment(id, user.uid, {
        userName: user.displayName || `Kullanıcı ${String(user.uid || '').slice(0, 6)}`,
        text,
        clientId,
      });
      setCommentText('');
    } catch (err) {
      const queued = await enqueueSocialOutboxAction({
        type: 'create_comment',
        uid: user.uid,
        postId: id,
        text,
        userName: user.displayName || `Kullanıcı ${String(user.uid || '').slice(0, 6)}`,
        clientId: `${user.uid}_${Date.now()}`,
      });
      if (queued) {
        setCommentText('');
        showAppDialog('Cevrimdisi islem', 'Yorum kuyruga alindi. Internet gelince otomatik gonderilecek.');
      } else {
        showAppDialog('Yorum gönderilemedi', err.message);
      }
    } finally {
      setCommentBusy(false);
    }
  };

  const handleToggleSave = async () => {
    if (!user?.uid || !id || !post || saveBusy) return;
    try {
      setSaveBusy(true);
      await toggleSavedPost(id, user.uid, {
        ownerUid: post.ownerUid || null,
        ownerName: post.ownerName || null,
        imageUrl: post.imageUrl || post.videoThumbnailUrl || null,
        caption: post.caption || '',
      });
    } catch (err) {
      showAppDialog('Kaydetme hatasi', err.message);
    } finally {
      setSaveBusy(false);
    }
  };

  const handleShare = async () => {
    if (!post) return;
    try {
      const lines = [`${post.ownerName || 'PetCare kullanicisi'} paylasimi`];
      if (post.caption) lines.push(post.caption);
      lines.push(`PetCare gonderisi: ${id}`);
      await Share.share({ message: lines.join('\n') });
    } catch (err) {
      showAppDialog('Paylasim hatasi', err?.message || 'Paylasim acilamadi.');
    }
  };

  const handleHidePost = async () => {
    if (!user?.uid || !post?.id) return;
    try {
      await hideSocialPost(user.uid, post.id, {
        ownerUid: post.ownerUid || null,
        caption: post.caption || '',
      });
      showAppDialog('Gizlendi', 'Bu gonderi akisinizdan gizlendi.');
    } catch (err) {
      showAppDialog('Islem basarisiz', err?.message || 'Gonderi gizlenemedi.');
    }
  };

  const handleBlockUser = async () => {
    if (!user?.uid || !post?.ownerUid || post.ownerUid === user.uid) return;
    try {
      await blockSocialUser(user.uid, post.ownerUid, {
        ownerName: post.ownerName || null,
      });
      showAppDialog('Kullanici engellendi', 'Bu kullanicinin paylasimlari gizlenecek.');
    } catch (err) {
      showAppDialog('Islem basarisiz', err?.message || 'Kullanici engellenemedi.');
    }
  };

  const submitReport = async (reason) => {
    if (!user?.uid || !post?.id) return;
    try {
      await reportSocialPost(user.uid, post.id, {
        ownerUid: post.ownerUid || null,
        reason,
      });
      showAppDialog('Sikayet alindi', 'Paylasim incelemeye gonderildi.');
    } catch (err) {
      showAppDialog('Sikayet gonderilemedi', err?.message || 'Lutfen tekrar deneyin.');
    }
  };

  const handleReportPost = () => {
    showAppDialog('Sikayet nedeni', 'Bu paylasim neden sorunlu?', [
      { text: 'Iptal', style: 'cancel' },
      { text: 'Spam', onPress: () => submitReport('spam') },
      { text: 'Siddet', onPress: () => submitReport('violence') },
      { text: 'Nefret', onPress: () => submitReport('hate') },
      { text: 'Diger', onPress: () => submitReport('other') },
    ]);
  };

  const handleOpenPostActions = () => {
    const isOwnPost = !!(user?.uid && post?.ownerUid && post.ownerUid === user.uid);
    const actions = [
      { text: 'Iptal', style: 'cancel' },
      { text: 'Sikayet et', onPress: handleReportPost },
      { text: 'Gonderiyi gizle', onPress: handleHidePost },
    ];
    if (!isOwnPost) {
      actions.splice(2, 0, { text: 'Kullaniciyi engelle', style: 'destructive', onPress: handleBlockUser });
    }
    showAppDialog('Paylasim secenekleri', undefined, actions);
  };

  const playDoubleTapHeart = () => {
    heartScale.setValue(0.6);
    heartOpacity.setValue(0);
    Animated.sequence([
      Animated.parallel([
        Animated.timing(heartScale, {
          toValue: 1.2,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(heartOpacity, {
          toValue: 1,
          duration: 120,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(heartScale, {
          toValue: 1,
          duration: 120,
          useNativeDriver: true,
        }),
        Animated.timing(heartOpacity, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  };

  const handleMediaPress = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 260) {
      if (singleTapTimeoutRef.current) {
        clearTimeout(singleTapTimeoutRef.current);
        singleTapTimeoutRef.current = null;
      }
      lastTapRef.current = 0;
      playDoubleTapHeart();
      if (!liked) {
        handleToggleLike();
      }
      return;
    }
    lastTapRef.current = now;
    singleTapTimeoutRef.current = setTimeout(() => {
      singleTapTimeoutRef.current = null;
    }, 260);
  };

  return (
    <Screen title="Gönderi Detayı" subtitle={subtitle} scroll>
      {error ? (
        <Card style={styles.errorCard}>
          <View style={styles.errorRow}>
            <MaterialIcons name="error-outline" size={18} color={PetCareTheme.colors.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        </Card>
      ) : null}

      {post ? (
        <Card style={styles.postCard}>
          <View style={styles.postHeader}>
            <View style={styles.avatarWrap}>
              <View style={styles.avatarGlow} />
              <View style={styles.avatarInner}>
                <MaterialIcons name="pets" size={17} color="#2D638F" />
              </View>
            </View>

            <View style={{ flex: 1 }}>
              <View style={styles.ownerRow}>
                <Text style={styles.ownerName} numberOfLines={1}>
                  {post.ownerName || 'PetCare Kullanıcısı'}
                </Text>
                {post.petName ? (
                  <View style={styles.petChip}>
                    <MaterialIcons name="pets" size={12} color="#4E7BA0" />
                    <Text style={styles.petChipText}>{post.petName}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.postMeta}>{formatDateTime(post.createdAt)}</Text>
            </View>
            <Pressable
              onPress={handleOpenPostActions}
              accessibilityRole="button"
              accessibilityLabel="Paylaşım seçenekleri"
              hitSlop={8}
              style={({ pressed }) => [styles.menuBtn, pressed && { opacity: 0.85 }]}>
              <MaterialIcons name="more-horiz" size={18} color="#6E8EA5" />
            </Pressable>
          </View>

          {mediaPreviewUri ? (
            <Pressable onPress={handleMediaPress} style={styles.mediaPressable}>
              <View style={styles.imageShell}>
                <Image source={{ uri: mediaPreviewUri }} style={styles.postImage} contentFit="cover" />
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.doubleTapHeartOverlay,
                    { opacity: heartOpacity, transform: [{ scale: heartScale }] },
                  ]}>
                  <MaterialIcons name="favorite" size={54} color="#FFFFFF" />
                </Animated.View>
              </View>
            </Pressable>
          ) : hasVideo ? (
            <Pressable onPress={handleMediaPress} style={styles.mediaPressable}>
              <View style={[styles.imagePlaceholder, styles.videoPlaceholder]}>
                <View style={styles.videoPlaceholderIcon}>
                  <MaterialIcons name="play-arrow" size={28} color="#FFFFFF" />
                </View>
                <Text style={styles.videoPlaceholderTitle}>Video gönderisi</Text>
                <Text style={styles.videoPlaceholderText}>Önizleme yok. Video oynatma bir sonraki adımda açılacak.</Text>
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.doubleTapHeartOverlay,
                    { opacity: heartOpacity, transform: [{ scale: heartScale }] },
                  ]}>
                  <MaterialIcons name="favorite" size={54} color="#FFFFFF" />
                </Animated.View>
              </View>
            </Pressable>
          ) : (
            <Pressable onPress={handleMediaPress} style={styles.mediaPressable}>
              <View style={styles.imagePlaceholder}>
                <View style={styles.imagePlaceholderGlowA} />
                <View style={styles.imagePlaceholderGlowB} />
                <View style={styles.imagePlaceholderIcon}>
                  <MaterialIcons name="image-not-supported" size={22} color="#7291A8" />
                </View>
                <Text style={styles.imagePlaceholderTitle}>Fotoğraf yok</Text>
                <Text style={styles.imagePlaceholderText}>Bu gönderi şu an görselsiz paylaşıldı.</Text>
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.doubleTapHeartOverlay,
                    { opacity: heartOpacity, transform: [{ scale: heartScale }] },
                  ]}>
                  <MaterialIcons name="favorite" size={54} color="#FFFFFF" />
                </Animated.View>
              </View>
            </Pressable>
          )}

          {post.caption ? <Text style={styles.caption}>{post.caption}</Text> : null}

          <View style={styles.metaStatsRow}>
            <MetaStat icon="favorite" value={post.likeCount || 0} label="beğeni" tone="rose" />
            <MetaStat icon="chat-bubble-outline" value={post.commentCount || 0} label="yorum" tone="sky" />
          </View>

          <View style={styles.postInsightsRow}>
            <Text style={styles.postInsightsText}>
              {Number(post.likeCount || 0)} beğeni
              <Text style={styles.postInsightsDot}> • </Text>
              {Number(post.commentCount || 0)} yorum
            </Text>
          </View>

          <View style={styles.actionsRow}>
            <Pressable
              onPress={handleToggleLike}
              style={({ pressed }) => [
                styles.actionIconBtn,
                liked && styles.actionIconBtnLiked,
                pressed && { opacity: 0.9 },
              ]}>
              <MaterialIcons name={liked ? 'favorite' : 'favorite-border'} size={18} color={liked ? '#C63A48' : '#2C5E86'} />
              <Text style={[styles.actionIconText, liked && styles.actionTextLiked]}>{liked ? 'Beğenildi' : 'Beğen'}</Text>
            </Pressable>

            <Pressable
              onPress={openCommentsSheet}
              style={({ pressed }) => [styles.actionMiniBtn, pressed && { opacity: 0.9 }]}>
              <MaterialIcons name="chat-bubble-outline" size={18} color="#2C5E86" />
            </Pressable>

            <Pressable
              onPress={handleShare}
              style={({ pressed }) => [styles.actionMiniBtn, pressed && { opacity: 0.9 }]}>
              <MaterialIcons name="send" size={18} color="#2C5E86" />
            </Pressable>

            <Pressable
              onPress={handleToggleSave}
              disabled={saveBusy}
              style={({ pressed }) => [styles.actionMiniBtn, saveBusy && { opacity: 0.6 }, pressed && { opacity: 0.9 }]}>
              <MaterialIcons name={saved ? 'bookmark' : 'bookmark-border'} size={18} color="#2C5E86" />
            </Pressable>
          </View>
        </Card>
      ) : null}

      <Card style={styles.commentEntryCard}>
        <View style={styles.commentEntryRow}>
          <View style={styles.commentEntryIcon}>
            <MaterialIcons name="forum" size={18} color="#3A6E95" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.commentEntryTitle}>Yorumlar</Text>
            <Text style={styles.commentEntryText}>
              {comments.length > 0 ? `${comments.length} yorum var. Sohbete katılın.` : 'Henüz yorum yok. İlk yorumu siz yazın.'}
            </Text>
          </View>
          <Button title="Aç" variant="secondary" onPress={openCommentsSheet} />
        </View>
      </Card>

      <Modal visible={commentsSheetVisible} animationType="none" transparent onRequestClose={closeCommentsSheet}>
        <KeyboardAvoidingView
          style={styles.sheetKeyboardWrap}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 20 : 0}>
          <View style={styles.sheetRoot}>
            <Pressable style={styles.sheetBackdrop} onPress={closeCommentsSheet} />
            <Animated.View style={[styles.sheetCard, { transform: [{ translateY: sheetTranslateY }] }]}>
              <View style={styles.sheetHandleHit} {...sheetPanResponder.panHandlers}>
                <View style={styles.sheetHandle} />
              </View>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Yorumlar</Text>
              <View style={styles.sheetHeaderActions}>
                <Pressable onPress={toggleSheetMode} style={({ pressed }) => [styles.sheetHeaderBtn, pressed && { opacity: 0.8 }]}>
                  <MaterialIcons
                    name={sheetMode === 'full' ? 'keyboard-arrow-down' : 'keyboard-arrow-up'}
                    size={18}
                    color="#456A87"
                  />
                </Pressable>
                <Pressable onPress={closeCommentsSheet} style={({ pressed }) => [styles.sheetHeaderBtn, pressed && { opacity: 0.8 }]}> 
                  <MaterialIcons name="close" size={18} color="#456A87" />
                </Pressable>
              </View>
            </View>

            {comments.length === 0 ? (
              <View style={styles.sheetEmptyWrap}>
                <View style={styles.emptyCommentsIcon}>
                  <MaterialIcons name="forum" size={20} color="#5A84A6" />
                </View>
                <Text style={styles.emptyCommentsTitle}>Henüz yorum yok</Text>
                <Text style={styles.emptyCommentsText}>İlk yorumu yazarak sohbeti başlatabilirsiniz.</Text>
              </View>
            ) : (
              <FlatList
                data={comments}
                keyExtractor={(comment) => comment.id}
                renderItem={({ item: comment }) => (
                  <Card style={styles.commentCard}>
                    <View style={styles.commentHeader}>
                      <View style={styles.commentAvatar}>
                        <MaterialIcons name="person" size={14} color="#5E86A8" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.commentOwner}>{comment.userName || 'PetCare Kullanıcısı'}</Text>
                        <Text style={styles.commentMeta}>{formatDateTime(comment.createdAt)}</Text>
                      </View>
                    </View>
                    <Text style={styles.commentText}>{comment.text}</Text>
                  </Card>
                )}
                ItemSeparatorComponent={() => <View style={styles.commentListGap} />}
                removeClippedSubviews
                initialNumToRender={8}
                maxToRenderPerBatch={12}
                windowSize={6}
                contentContainerStyle={styles.sheetListContent}
                showsVerticalScrollIndicator={false}
              />
            )}

            <View style={styles.sheetComposer}>
              <Field
                label="Yorum"
                value={commentText}
                onChangeText={setCommentText}
                placeholder="Yorumunuzu yazın..."
                multiline
                autoCapitalize="sentences"
                onFocus={() => snapSheetTo('full')}
              />
              <View style={styles.sheetComposerFooter}>
                <Text style={styles.commentHint}>Yorumlar toplulukta herkese görünür.</Text>
                <Button title="Gönder" onPress={handleSendComment} loading={commentBusy} disabled={!post} />
              </View>
            </View>
            </Animated.View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </Screen>
  );
}

function MetaStat({ icon, value, label, tone = 'sky' }) {
  const palette = metaStatTones[tone] || metaStatTones.sky;
  return (
    <View style={[styles.metaStatPill, { backgroundColor: palette.bg, borderColor: palette.border }]}>
      <MaterialIcons name={icon} size={13} color={palette.icon} />
      <Text style={[styles.metaStatText, { color: palette.text }]}>
        {value} {label}
      </Text>
    </View>
  );
}

const metaStatTones = {
  sky: { bg: '#F2F8F4', border: '#DCE9E0', icon: '#4F7C6F', text: '#6A857B' },
  rose: { bg: '#FFF6F1', border: '#F1DED2', icon: '#B97A4C', text: '#996A49' },
};

const styles = StyleSheet.create({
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
    color: PetCareTheme.colors.danger,
    lineHeight: 18,
    flex: 1,
  },
  postCard: {
    gap: 10,
    borderRadius: 18,
    borderColor: '#DCE8DF',
    backgroundColor: '#FFFFFF',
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
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: '#E8F3EC',
    borderWidth: 1,
    borderColor: '#D5E7DC',
  },
  avatarInner: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: '#FAFCFA',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#DFE9E1',
  },
  ownerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  ownerName: {
    color: '#1F5344',
    fontWeight: '700',
    fontSize: 14,
    flexShrink: 1,
  },
  petChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EDF6F1',
    borderWidth: 1,
    borderColor: '#D8E6DD',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  petChipText: {
    color: '#496F63',
    fontSize: 11,
    fontWeight: '700',
  },
  postMeta: {
    color: '#6A857B',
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
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#DCE8DF',
    backgroundColor: '#F4F8F5',
  },
  postImage: {
    width: '100%',
    height: 260,
    backgroundColor: '#EEF3F7',
  },
  mediaPressable: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  doubleTapHeartOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePlaceholder: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DCE8DF',
    backgroundColor: '#FAFCFA',
    minHeight: 170,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    position: 'relative',
    overflow: 'hidden',
  },
  imagePlaceholderGlowA: {
    position: 'absolute',
    top: -14,
    right: -10,
    width: 84,
    height: 84,
    borderRadius: 999,
    backgroundColor: 'rgba(31, 122, 99, 0.12)',
  },
  imagePlaceholderGlowB: {
    position: 'absolute',
    bottom: -18,
    left: -8,
    width: 72,
    height: 72,
    borderRadius: 999,
    backgroundColor: 'rgba(228, 139, 63, 0.10)',
  },
  imagePlaceholderIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EAF4EE',
    borderWidth: 1,
    borderColor: '#D8E7DD',
  },
  imagePlaceholderTitle: {
    color: '#2F5A4D',
    fontSize: 13,
    fontWeight: '700',
  },
  imagePlaceholderText: {
    color: '#6A857B',
    fontSize: 12,
    textAlign: 'center',
  },
  videoPlaceholder: {
    backgroundColor: '#1F2D3A',
    borderColor: '#304457',
    gap: 8,
  },
  videoPlaceholderIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(255,255,255,0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoPlaceholderTitle: {
    color: '#F2F8FF',
    fontSize: 14,
    fontWeight: '800',
  },
  videoPlaceholderText: {
    color: '#D1DED6',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  caption: {
    color: PetCareTheme.colors.text,
    lineHeight: 19,
    fontSize: 13,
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
  postInsightsRow: {
    marginTop: -2,
  },
  postInsightsText: {
    color: '#56776D',
    fontSize: 12,
    fontWeight: '600',
  },
  postInsightsDot: {
    color: '#9CB0C1',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  actionIconBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderColor: '#D9E6DD',
    backgroundColor: '#F8FBF9',
  },
  actionIconBtnLiked: {
    borderColor: '#F2CED5',
    backgroundColor: '#FFF3F5',
  },
  actionMiniBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D9E6DD',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionIconText: {
    color: '#2B5F4F',
    fontSize: 12,
    fontWeight: '700',
  },
  actionTextLiked: {
    color: '#C63A48',
  },
  commentEntryCard: {
    borderColor: '#DCE8DF',
    backgroundColor: '#FBFDFC',
  },
  commentEntryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  commentEntryIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#EAF4EE',
    borderWidth: 1,
    borderColor: '#D5E7DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentEntryTitle: {
    color: '#255446',
    fontSize: 14,
    fontWeight: '700',
  },
  commentEntryText: {
    color: '#67847A',
    fontSize: 12,
    lineHeight: 17,
  },
  sheetRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetKeyboardWrap: {
    flex: 1,
  },
  sheetBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(17, 38, 33, 0.45)',
  },
  sheetCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: '#D9E6DD',
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 12,
    maxHeight: '84%',
    minHeight: 360,
    gap: 10,
  },
  sheetHandle: {
    width: 44,
    height: 4,
    borderRadius: 3,
    alignSelf: 'center',
    backgroundColor: '#D1DED6',
  },
  sheetHandleHit: {
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sheetTitle: {
    color: '#255446',
    fontSize: 16,
    fontWeight: '800',
  },
  sheetHeaderBtn: {
    width: 30,
    height: 30,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#D9E6DD',
    backgroundColor: '#F7FBFF',
  },
  sheetEmptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 18,
  },
  sheetListContent: {
    paddingBottom: 8,
  },
  sheetComposer: {
    borderTopWidth: 1,
    borderTopColor: '#DEE8E0',
    paddingTop: 10,
    gap: 8,
  },
  sheetComposerFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  commentHint: {
    color: '#708A81',
    fontSize: 11,
    flex: 1,
  },
  emptyCommentsIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EDF6F1',
    borderWidth: 1,
    borderColor: '#D7E6DC',
  },
  emptyCommentsTitle: {
    color: '#29587D',
    fontWeight: '700',
  },
  emptyCommentsText: {
    color: '#67857A',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
  },
  commentListGap: {
    height: 12,
  },
  commentCard: {
    gap: 8,
    borderColor: '#DEE8E0',
    backgroundColor: '#FFFFFF',
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  commentAvatar: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: '#EAF3ED',
    borderWidth: 1,
    borderColor: '#DCE6DE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentOwner: {
    color: PetCareTheme.colors.text,
    fontWeight: '700',
    fontSize: 13,
  },
  commentMeta: {
    color: PetCareTheme.colors.textMuted,
    fontSize: 11,
  },
  commentText: {
    color: PetCareTheme.colors.text,
    lineHeight: 19,
    fontSize: 13,
  },
});
