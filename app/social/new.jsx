import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';

import { AuthGate } from '@/components/pc/auth-guard';
import { Button, Card, ErrorText, Field, Screen } from '@/components/pc/ui';
import { PetCareTheme } from '@/constants/petcare-theme';
import { pickSocialMediaFromLibrary, uploadSocialPostMedia } from '@/lib/media';
import { createSocialPost } from '@/lib/petcare-db';
import { useAuth } from '@/providers/auth-provider';
import { showAppDialog } from '@/lib/dialog';

function isVideoAsset(asset) {
  if (!asset) return false;
  const type = String(asset?.type || '').toLowerCase();
  const mime = String(asset?.mimeType || '').toLowerCase();
  const uri = String(asset?.uri || '').toLowerCase();
  return type === 'video' || mime.startsWith('video/') || /\.(mp4|mov|m4v|webm)(\?|$)/i.test(uri);
}

export default function NewSocialPostRoute() {
  return (
    <AuthGate>
      <NewSocialPostScreen />
    </AuthGate>
  );
}

function NewSocialPostScreen() {
  const { user } = useAuth();
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [caption, setCaption] = useState('');
  const [petName, setPetName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const mediaIsVideo = useMemo(() => isVideoAsset(selectedMedia), [selectedMedia]);
  const selectedUri = selectedMedia?.uri || '';

  const closeScreen = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(tabs)/social');
  };

  const handlePickMedia = async () => {
    try {
      const asset = await pickSocialMediaFromLibrary();
      if (!asset) return;
      setSelectedMedia(asset);
    } catch (err) {
      showAppDialog('Medya seçilemedi', err?.message || 'Dosya seçilemedi.');
    }
  };

  const handleSubmit = async () => {
    if (!selectedUri) {
      setError('Paylaşım için fotoğraf veya video seçmelisiniz.');
      return;
    }

    try {
      setSaving(true);
      setError('');

      const uploaded = await uploadSocialPostMedia({
        uid: user.uid,
        uri: selectedUri,
        fileName: selectedMedia?.fileName || '',
        mimeType: selectedMedia?.mimeType || '',
        mediaType: mediaIsVideo ? 'video' : 'image',
      });

      await createSocialPost(user.uid, {
        ownerName: user?.displayName || user?.email || `Kullanici ${String(user?.uid || '').slice(0, 6)}`,
        ownerPhotoUrl: null,
        petName: petName.trim() || null,
        mediaType: mediaIsVideo ? 'video' : 'image',
        imageUrl: mediaIsVideo ? null : uploaded.photoUrl,
        imagePath: mediaIsVideo ? null : uploaded.photoPath || null,
        videoUrl: mediaIsVideo ? uploaded.fileUrl : null,
        videoPath: mediaIsVideo ? uploaded.filePath || null : null,
        videoThumbnailUrl: null,
        caption: caption.trim() || '',
      });

      showAppDialog('Başarılı', 'Paylaşım oluşturuldu.');
      router.replace('/(tabs)/social');
    } catch (err) {
      setError(err?.message || 'Paylaşım oluşturulamadı.');
    } finally {
      setSaving(false);
    }
  };

  const ownerLabel = user?.displayName || user?.email || 'PetCare Kullanıcısı';
  const ownerBadgeText = (user?.displayName || user?.email || 'P').slice(0, 1).toUpperCase();

  return (
    <Screen title="Paylaşım Oluştur" subtitle="Pet fotoğrafınızı veya videonuzu paylaşın" scroll>
      <Card>
        <Text style={styles.label}>Medya</Text>
        <Pressable onPress={handlePickMedia} style={styles.mediaPickerBox}>
          {selectedUri && !mediaIsVideo ? (
            <Image source={{ uri: selectedUri }} style={styles.mediaPreview} contentFit="cover" />
          ) : selectedUri && mediaIsVideo ? (
            <View style={styles.videoPlaceholder}>
              <View style={styles.videoIconWrap}>
                <MaterialIcons name="play-arrow" size={28} color="#FFFFFF" />
              </View>
              <Text style={styles.videoPlaceholderTitle}>Video seçildi</Text>
              <Text style={styles.videoPlaceholderText} numberOfLines={1}>
                {selectedMedia?.fileName || 'Video'}
              </Text>
            </View>
          ) : (
            <View style={styles.placeholderWrap}>
              <Text style={styles.placeholderTitle}>Fotoğraf veya video seç</Text>
              <Text style={styles.placeholderText}>Paylaşım için galeriden medya ekleyin</Text>
            </View>
          )}
        </Pressable>
        <Button title="Galeriden Seç" variant="secondary" onPress={handlePickMedia} />
      </Card>

      <Card>
        <View style={styles.ownerPreviewRow}>
          <View style={styles.ownerPreviewBadge}>
            <Text style={styles.ownerPreviewBadgeText}>{ownerBadgeText}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.ownerPreviewTitle}>Paylaşım sahibi</Text>
            <Text style={styles.ownerPreviewValue}>{ownerLabel}</Text>
          </View>
        </View>

        <Field
          label="Pet adı (opsiyonel)"
          value={petName}
          onChangeText={setPetName}
          placeholder="Örn. Minnoş"
          autoCapitalize="words"
        />
        <Field
          label="Açıklama"
          value={caption}
          onChangeText={setCaption}
          placeholder="Paylaşımınız hakkında kısa bir not..."
          multiline
          autoCapitalize="sentences"
        />
        <ErrorText>{error}</ErrorText>
        <Text style={styles.helperNotice}>Medya Firebase Storage&apos;a yüklenir ve gönderi Firestore&apos;a kaydedilir.</Text>
        <View style={styles.footerRow}>
          <Button title="İptal" variant="secondary" onPress={closeScreen} style={{ flex: 1 }} />
          <Button title="Paylaş" onPress={handleSubmit} loading={saving} style={{ flex: 1 }} />
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: {
    color: PetCareTheme.colors.text,
    fontWeight: '700',
    fontSize: 14,
  },
  mediaPickerBox: {
    minHeight: 220,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: PetCareTheme.colors.border,
    backgroundColor: PetCareTheme.colors.surfaceAlt,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaPreview: {
    width: '100%',
    height: 220,
  },
  videoPlaceholder: {
    width: '100%',
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#1F2D3A',
    paddingHorizontal: 16,
  },
  videoIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoPlaceholderTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  videoPlaceholderText: {
    color: '#D8E7F3',
    fontSize: 12,
    maxWidth: '92%',
  },
  placeholderWrap: {
    alignItems: 'center',
    padding: 20,
    gap: 6,
  },
  placeholderTitle: {
    color: PetCareTheme.colors.text,
    fontWeight: '700',
  },
  placeholderText: {
    color: PetCareTheme.colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
  },
  ownerPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 2,
  },
  ownerPreviewBadge: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: '#EAF4FD',
    borderWidth: 1,
    borderColor: '#D7E8F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ownerPreviewBadgeText: {
    color: '#2C5E86',
    fontWeight: '700',
    fontSize: 14,
  },
  ownerPreviewTitle: {
    color: '#6F8EA6',
    fontSize: 11,
    fontWeight: '600',
  },
  ownerPreviewValue: {
    color: PetCareTheme.colors.text,
    fontWeight: '700',
    fontSize: 13,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 8,
  },
  helperNotice: {
    color: '#7A95AB',
    fontSize: 12,
    lineHeight: 17,
  },
});
