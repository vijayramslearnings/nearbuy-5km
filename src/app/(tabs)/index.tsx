import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FloatingCartBar } from '@/components/FloatingCartBar';
import { ShopCard } from '@/components/ShopCard';
import { Palette } from '@/constants/palette';
import { USER_AVATAR_IMAGE } from '@/constants/shopImages';
import { useApp } from '@/context/AppContext';
import { CATEGORIES, NEIGHBORHOODS } from '@/data/mockData';
import { detectSearchIntent, SAMPLE_VOICE_QUERIES, scoreShopMatch } from '@/utils/clientML';
import { formatDistance } from '@/utils/secureStorage';

type HomeFilter = 'all' | 'delivery' | 'directions' | 'open' | 'favorites';
type SortMode = 'nearest' | 'rating' | 'fastest';

export default function HomeScreen() {
  const router = useRouter();
  const {
    strings,
    selectedArea,
    isUsingGps,
    setSelectedAreaId,
    detectDeviceGps,
    radiusKm,
    setRadiusKm,
    nearbyShops,
    smartPicks,
    favoriteShopIds,
    recentSearches,
    recordSearch,
    clearRecentSearches,
    cartCount,
  } = useApp();

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [filter, setFilter] = useState<HomeFilter>('all');
  const [sortBy, setSortBy] = useState<SortMode>('nearest');
  const [areaModalVisible, setAreaModalVisible] = useState(false);
  const [voiceModalVisible, setVoiceModalVisible] = useState(false);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [detectingGps, setDetectingGps] = useState(false);
  const [isListeningVoice, setIsListeningVoice] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 220);
    return () => clearTimeout(timer);
  }, [query]);

  const detectedIntent = useMemo(() => detectSearchIntent(debouncedQuery), [debouncedQuery]);
  const intentCategory = useMemo(
    () => (detectedIntent ? CATEGORIES.find((c) => c.id === detectedIntent.category) : null),
    [detectedIntent]
  );

  const filteredShops = useMemo(() => {
    const q = debouncedQuery.trim();
    const base = nearbyShops.filter((shop) => {
      if (filter === 'delivery' && !shop.isRegistered) return false;
      if (filter === 'directions' && shop.isRegistered) return false;
      if (filter === 'open' && !shop.isOpen) return false;
      if (filter === 'favorites' && !favoriteShopIds.includes(shop.id)) return false;
      return true;
    });

    if (q) {
      return base
        .map((shop) => ({
          shop,
          score: scoreShopMatch(shop, q, detectedIntent),
        }))
        .filter((entry) => entry.score > 0)
        .sort((a, b) => b.score - a.score || a.shop.distanceKm - b.shop.distanceKm)
        .map((entry) => entry.shop);
    }

    const sorted = [...base];
    if (sortBy === 'rating') {
      sorted.sort((a, b) => b.rating - a.rating || a.distanceKm - b.distanceKm);
    } else if (sortBy === 'fastest') {
      sorted.sort((a, b) => a.etaMins - b.etaMins || a.distanceKm - b.distanceKm);
    } else {
      sorted.sort((a, b) => a.distanceKm - b.distanceKm);
    }
    return sorted;
  }, [debouncedQuery, detectedIntent, favoriteShopIds, filter, nearbyShops, sortBy]);

  const handleUseGps = async () => {
    setDetectingGps(true);
    try {
      const ok = await detectDeviceGps();
      if (ok) setAreaModalVisible(false);
    } finally {
      setDetectingGps(false);
    }
  };

  const handleWebVoiceListen = () => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) return;

    try {
      const rec = new SpeechRec() as {
        lang: string;
        onresult: (e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      rec.lang = 'en-IN';
      setIsListeningVoice(true);
      rec.onresult = (e) => {
        const spoken = e.results?.[0]?.[0]?.transcript || '';
        if (spoken) {
          setQuery(spoken);
          recordSearch(spoken);
          setVoiceModalVisible(false);
        }
      };
      rec.onerror = () => setIsListeningVoice(false);
      rec.onend = () => setIsListeningVoice(false);
      rec.start();
    } catch {
      setIsListeningVoice(false);
    }
  };

  const hasWebSpeech =
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
        .SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
    );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={[styles.scroll, cartCount > 0 && { paddingBottom: 92 }]}
        showsVerticalScrollIndicator={false}>
        {/* Top Location Bar */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setAreaModalVisible(true)} style={styles.locationBtn}>
            <Ionicons
              name={isUsingGps ? 'navigate-circle' : 'location'}
              size={20}
              color={Palette.orange}
            />
            <Text numberOfLines={1} style={styles.locationTitle}>
              {selectedArea.name}
            </Text>
            <Ionicons name="chevron-down" size={16} color={Palette.subtext} />
          </TouchableOpacity>

          <View style={styles.headerRight}>
            <TouchableOpacity onPress={() => setAreaModalVisible(true)} style={styles.radiusBadge}>
              <Text style={styles.radiusText}>
                {strings.withinPrefix} {radiusKm} km
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => router.push('/profile')} style={styles.avatarWrap}>
              <Image source={USER_AVATAR_IMAGE} style={styles.avatarImg} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Smart Search Bar with Mic & Sliders Filter */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={Palette.subtext} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => recordSearch(query)}
            placeholder={strings.searchPlaceholder}
            placeholderTextColor="#9CA3AF"
            style={styles.searchInput}
          />
          {query.length > 0 ? (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color={Palette.subtext} />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity onPress={() => setVoiceModalVisible(true)} style={styles.iconActionBtn}>
            <Ionicons name="mic-outline" size={18} color={Palette.subtext} />
          </TouchableOpacity>
          <View style={styles.searchDivider} />
          <TouchableOpacity onPress={() => setFilterModalVisible(true)} style={styles.iconActionBtn}>
            <Ionicons
              name="options-outline"
              size={18}
              color={sortBy !== 'nearest' || filter !== 'all' ? Palette.orange : Palette.subtext}
            />
          </TouchableOpacity>
        </View>

        {/* Recent Searches */}
        {query.length === 0 && recentSearches.length > 0 && (
          <View style={styles.recentWrap}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {recentSearches.map((term) => (
                <TouchableOpacity
                  key={term}
                  onPress={() => setQuery(term)}
                  style={styles.recentChip}>
                  <Ionicons name="time-outline" size={12} color={Palette.subtext} />
                  <Text style={styles.recentText}>{term}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity onPress={clearRecentSearches} style={styles.clearRecentBtn}>
                <Text style={styles.clearRecentText}>Clear</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        )}

        {/* On-Device ML Intent Banner */}
        {intentCategory && debouncedQuery.trim().length >= 3 && (
          <TouchableOpacity
            onPress={() => {
              recordSearch(debouncedQuery);
              router.push(`/category/${intentCategory.id}`);
            }}
            style={styles.intentBanner}>
            <Ionicons name="sparkles" size={16} color={Palette.orange} />
            <Text style={styles.intentText}>
              Smart Match: Looking for <Text style={{ fontWeight: '800' }}>{intentCategory.title}</Text>? Tap to view all within {radiusKm} km
            </Text>
            <Ionicons name="chevron-forward" size={16} color={Palette.orange} />
          </TouchableOpacity>
        )}

        {/* Filter Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsRow}>
          {(
            [
              { id: 'all', label: `${strings.allFilter} (${radiusKm} km)` },
              { id: 'delivery', label: strings.deliveryOnly },
              { id: 'directions', label: strings.directionsOnly },
              { id: 'open', label: strings.openNow },
              { id: 'favorites', label: strings.favoritesOnly },
            ] as const
          ).map((chip) => {
            const active = filter === chip.id;
            return (
              <TouchableOpacity
                key={chip.id}
                onPress={() => setFilter(chip.id)}
                style={[styles.chip, active && styles.chipActive]}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{chip.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* 2x4 Category Grid matching finalized mockup */}
        <View style={styles.grid}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              activeOpacity={0.85}
              onPress={() => router.push(`/category/${cat.id}`)}
              style={[styles.catCard, { backgroundColor: cat.bgColor }]}>
              <Ionicons
                name={cat.icon as keyof typeof Ionicons.glyphMap}
                size={27}
                color={cat.accentColor}
              />
              <Text numberOfLines={1} style={styles.catTitle}>
                {cat.title}
              </Text>
              {cat.subtitle ? (
                <Text numberOfLines={1} style={styles.catSub}>
                  {cat.subtitle}
                </Text>
              ) : null}
            </TouchableOpacity>
          ))}
        </View>

        {/* Nearby Within 5 km List */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {strings.nearbyTitle} {radiusKm} km
          </Text>
          <Text style={styles.sectionCount}>{filteredShops.length} found</Text>
        </View>

        {filteredShops.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="storefront-outline" size={32} color={Palette.subtext} />
            <Text style={styles.emptyTitle}>No matching shops within {radiusKm} km</Text>
            <Text style={styles.emptySub}>Try clearing filters or increasing radius up to 5 km.</Text>
          </View>
        ) : (
          filteredShops.map((shop) => (
            <ShopCard
              key={shop.id}
              shop={shop}
              onPress={() => {
                if (query.trim().length >= 2) recordSearch(query);
                router.push(`/shop/${shop.id}`);
              }}
            />
          ))
        )}

        {/* On-Device Smart Picks for Current Hour */}
        {query.length === 0 && filter === 'all' && smartPicks.length > 0 && (
          <View style={styles.smartSection}>
            <View style={styles.smartHeader}>
              <Ionicons name="flash" size={15} color={Palette.orange} />
              <Text style={styles.smartTitle}>{strings.smartPicksTitle}</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {smartPicks.map((shop) => (
                <TouchableOpacity
                  key={shop.id}
                  onPress={() => router.push(`/shop/${shop.id}`)}
                  style={styles.smartCard}>
                  <Text numberOfLines={1} style={styles.smartShopName}>
                    {shop.name}
                  </Text>
                  <Text numberOfLines={1} style={styles.smartShopMeta}>
                    {shop.subType} • {formatDistance(shop.distanceKm)}
                  </Text>
                  <View style={styles.smartBottom}>
                    <Text style={styles.smartRating}>{shop.rating.toFixed(1)} ★</Text>
                    <Text
                      style={[
                        styles.smartTag,
                        { color: shop.isRegistered ? Palette.green : Palette.navy },
                      ]}>
                      {shop.isRegistered ? 'Order / Book' : 'Directions'}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
      </ScrollView>

      <FloatingCartBar bottomOffset={10} />

      {/* Area, GPS & Radius Picker Modal */}
      <Modal
        visible={areaModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setAreaModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalTop}>
              <Text style={styles.modalTitle}>Location & 5 km Radius</Text>
              <TouchableOpacity onPress={() => setAreaModalVisible(false)}>
                <Ionicons name="close" size={22} color={Palette.text} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              disabled={detectingGps}
              onPress={handleUseGps}
              style={styles.gpsBtn}>
              <Ionicons name="locate" size={18} color="#FFFFFF" />
              <Text style={styles.gpsBtnText}>
                {detectingGps ? 'Detecting GPS...' : 'Use Current GPS Location'}
              </Text>
            </TouchableOpacity>
            <Text style={styles.gpsNote}>
              Only foreground location is used while browsing shops within 5 km.
            </Text>

            <Text style={styles.modalLabel}>Or Choose Sample Neighborhood</Text>
            {NEIGHBORHOODS.map((area) => (
              <TouchableOpacity
                key={area.id}
                onPress={() => setSelectedAreaId(area.id)}
                style={[
                  styles.modalRow,
                  !isUsingGps && selectedArea.id === area.id && styles.modalRowActive,
                ]}>
                <Ionicons
                  name={
                    !isUsingGps && selectedArea.id === area.id
                      ? 'radio-button-on'
                      : 'radio-button-off'
                  }
                  size={18}
                  color={
                    !isUsingGps && selectedArea.id === area.id ? Palette.orange : Palette.subtext
                  }
                />
                <Text style={styles.modalRowText}>{area.name}</Text>
              </TouchableOpacity>
            ))}

            <Text style={[styles.modalLabel, { marginTop: 14 }]}>Search Radius (Max 5 km)</Text>
            <View style={styles.radiusChoices}>
              {[1, 3, 5].map((km) => (
                <TouchableOpacity
                  key={km}
                  onPress={() => setRadiusKm(km)}
                  style={[
                    styles.radiusChoiceBtn,
                    radiusKm === km && styles.radiusChoiceBtnActive,
                  ]}>
                  <Text
                    style={[
                      styles.radiusChoiceText,
                      radiusKm === km && { color: '#FFFFFF' },
                    ]}>
                    Within {km} km
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity onPress={() => setAreaModalVisible(false)} style={styles.doneBtn}>
              <Text style={styles.doneBtnText}>Apply</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Sort & Filter Sliders Modal */}
      <Modal
        visible={filterModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFilterModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalTop}>
              <Text style={styles.modalTitle}>Sort & Filter Within 5 km</Text>
              <TouchableOpacity onPress={() => setFilterModalVisible(false)}>
                <Ionicons name="close" size={22} color={Palette.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>Sort By</Text>
            <View style={styles.radiusChoices}>
              {(
                [
                  { id: 'nearest', label: 'Nearest' },
                  { id: 'rating', label: 'Top Rated' },
                  { id: 'fastest', label: 'Fastest ETA' },
                ] as const
              ).map((s) => (
                <TouchableOpacity
                  key={s.id}
                  onPress={() => setSortBy(s.id)}
                  style={[styles.radiusChoiceBtn, sortBy === s.id && styles.radiusChoiceBtnActive]}>
                  <Text style={[styles.radiusChoiceText, sortBy === s.id && { color: '#FFFFFF' }]}>
                    {s.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.modalLabel}>Radius</Text>
            <View style={styles.radiusChoices}>
              {[1, 3, 5].map((km) => (
                <TouchableOpacity
                  key={km}
                  onPress={() => setRadiusKm(km)}
                  style={[
                    styles.radiusChoiceBtn,
                    radiusKm === km && styles.radiusChoiceBtnActive,
                  ]}>
                  <Text
                    style={[
                      styles.radiusChoiceText,
                      radiusKm === km && { color: '#FFFFFF' },
                    ]}>
                    {km} km
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                onPress={() => {
                  setSortBy('nearest');
                  setFilter('all');
                  setRadiusKm(5);
                  setFilterModalVisible(false);
                }}
                style={styles.resetBtn}>
                <Text style={styles.resetBtnText}>Reset</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setFilterModalVisible(false)}
                style={[styles.doneBtn, { flex: 1 }]}>
                <Text style={styles.doneBtnText}>Apply Filters</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Voice / Smart Query Quick-Try Modal */}
      <Modal
        visible={voiceModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setVoiceModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalTop}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="mic" size={20} color={Palette.orange} />
                <Text style={styles.modalTitle}>Voice & Smart Search</Text>
              </View>
              <TouchableOpacity onPress={() => setVoiceModalVisible(false)}>
                <Ionicons name="close" size={22} color={Palette.text} />
              </TouchableOpacity>
            </View>

            {hasWebSpeech && (
              <TouchableOpacity
                onPress={handleWebVoiceListen}
                style={[styles.gpsBtn, { backgroundColor: Palette.orange }]}>
                <Ionicons name="mic" size={18} color="#FFFFFF" />
                <Text style={styles.gpsBtnText}>
                  {isListeningVoice ? 'Listening... Speak now' : 'Tap to Speak'}
                </Text>
              </TouchableOpacity>
            )}

            <Text style={styles.gpsNote}>
              Tap any everyday phrase below to test on-device smart intent matching:
            </Text>
            {SAMPLE_VOICE_QUERIES.map((phrase) => (
              <TouchableOpacity
                key={phrase}
                onPress={() => {
                  setQuery(phrase);
                  recordSearch(phrase);
                  setVoiceModalVisible(false);
                }}
                style={styles.voicePhraseRow}>
                <Ionicons name="sparkles-outline" size={16} color={Palette.orange} />
                <Text style={styles.voicePhraseText}>"{phrase}"</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Palette.bg },
  scroll: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  locationBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, flex: 1 },
  locationTitle: { fontSize: 16, fontWeight: '800', color: Palette.text, maxWidth: 165 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  radiusBadge: {
    backgroundColor: Palette.green,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  radiusText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  avatarWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: Palette.card,
    borderRadius: 14,
    paddingLeft: 14,
    paddingRight: 10,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: 11,
  },
  searchInput: { flex: 1, fontSize: 13, color: Palette.text },
  iconActionBtn: { padding: 4 },
  searchDivider: { width: 1, height: 18, backgroundColor: Palette.border },
  recentWrap: { marginBottom: 10 },
  recentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    marginRight: 7,
  },
  recentText: { fontSize: 11, fontWeight: '600', color: Palette.text },
  clearRecentBtn: { justifyContent: 'center', paddingHorizontal: 6 },
  clearRecentText: { fontSize: 11, fontWeight: '700', color: Palette.subtext },
  intentBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Palette.orangeSoft,
    borderWidth: 1,
    borderColor: '#FED7AA',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    marginBottom: 10,
  },
  intentText: { flex: 1, fontSize: 12, color: '#9A3412' },
  chipsRow: { marginBottom: 14 },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: Palette.card,
    borderWidth: 1,
    borderColor: Palette.border,
    marginRight: 8,
  },
  chipActive: { backgroundColor: Palette.orange, borderColor: Palette.orange },
  chipText: { fontSize: 12, fontWeight: '700', color: Palette.text },
  chipTextActive: { color: '#FFFFFF' },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
    marginBottom: 16,
  },
  catCard: {
    width: '23.2%',
    minHeight: 82,
    borderRadius: 14,
    paddingHorizontal: 4,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
  },
  catTitle: { fontSize: 11, fontWeight: '800', color: Palette.text, marginTop: 6, textAlign: 'center' },
  catSub: { fontSize: 8.5, fontWeight: '600', color: Palette.subtext, marginTop: 1, textAlign: 'center' },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: Palette.text },
  sectionCount: { fontSize: 12, fontWeight: '700', color: Palette.subtext },
  smartSection: { marginTop: 8, marginBottom: 12 },
  smartHeader: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 8 },
  smartTitle: { fontSize: 14, fontWeight: '800', color: Palette.text },
  smartCard: {
    width: 176,
    backgroundColor: Palette.card,
    borderRadius: 14,
    padding: 11,
    marginRight: 10,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  smartShopName: { fontSize: 13, fontWeight: '800', color: Palette.text },
  smartShopMeta: { fontSize: 11, color: Palette.subtext, marginTop: 2 },
  smartBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  smartRating: { fontSize: 11, fontWeight: '800', color: Palette.green },
  smartTag: { fontSize: 11, fontWeight: '800' },
  emptyBox: {
    backgroundColor: Palette.card,
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Palette.border,
  },
  emptyTitle: { fontSize: 14, fontWeight: '800', color: Palette.text, marginTop: 8 },
  emptySub: { fontSize: 12, color: Palette.subtext, marginTop: 4, textAlign: 'center' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: Palette.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
  },
  modalTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: Palette.text },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Palette.navy,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 6,
  },
  gpsBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  gpsNote: { fontSize: 11, color: Palette.subtext, marginBottom: 12 },
  modalLabel: { fontSize: 12, fontWeight: '700', color: Palette.subtext, marginBottom: 8 },
  modalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 4,
  },
  modalRowActive: { backgroundColor: Palette.orangeSoft },
  modalRowText: { fontSize: 14, fontWeight: '600', color: Palette.text },
  radiusChoices: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  radiusChoiceBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  radiusChoiceBtnActive: { backgroundColor: Palette.green },
  radiusChoiceText: { fontSize: 12, fontWeight: '700', color: Palette.text },
  resetBtn: {
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetBtnText: { fontSize: 14, fontWeight: '800', color: Palette.text },
  doneBtn: {
    backgroundColor: Palette.orange,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  doneBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  voicePhraseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 11,
    marginBottom: 8,
  },
  voicePhraseText: { fontSize: 13, fontWeight: '700', color: Palette.text },
});
