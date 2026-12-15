import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import BottomNavBar from '../components/BottomNavBar';
import BidanNavBar from '../components/BidanNavBar';
import RiwayatKunjunganModal from '../components/RiwayatKunjunganModal';
import {
  POSYANDU_KADER,
  formatTanggalLahirDisplay,
  hitungUmurBulan,
  usePosyandu,
} from '../context/PosyanduContext';

// Token warna diambil dari frame Figma PPTI_Kader (node-id=1:160)
const COLORS = {
  background: '#FFFFFF',
  surfaceSubtle: '#F7F9FA',
  primary: '#006768',
  primaryDark: '#1D686A',
  mintLight: '#E6F4F1',
  mintSkeleton: '#C4E6E0',
  blueSkeleton: '#D9E3F6',
  textPrimary: '#121C2A',
  textSecondary: '#525F5D',
  textNav: '#3D4949',
  textMuted: '#6D7979',
  dotDivider: '#BCC9C7',
  borderSubtle: '#E2ECEA',
  danger: '#BA1A1A',
  dangerSoft: '#FDECEC',
  femaleSoft: '#FCE7F3',
  femaleText: '#9D174D',
  shadowTeal: '#0F8B8D',
};

export default function DataBalita({ navigation }) {
  const { width } = useWindowDimensions();
  const isTablet = width >= 720;
  const {
    balitaList,
    kunjunganList,
    posyanduList,
    currentUser,
    updateBalita,
    deleteBalita,
    showToast,
    showConfirm,
  } = usePosyandu();
  const isBidan = currentUser?.role === 'bidan';
  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState('ALL'); // 'ALL' | 'L' | 'P'
  const [ageFilter, setAgeFilter] = useState('ALL'); // 'ALL' | '0-12' | '13-24' | '25-60'
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [selectedBalita, setSelectedBalita] = useState(null);
  const [historyBalita, setHistoryBalita] = useState(null);

  // State Modal Edit Identitas Balita
  const [editingBalita, setEditingBalita] = useState(null);
  const [editNama, setEditNama] = useState('');
  const [editTglLahir, setEditTglLahir] = useState('');
  const [editGender, setEditGender] = useState('L');
  const [editOrtu, setEditOrtu] = useState('');
  const [editPosyandu, setEditPosyandu] = useState('');
  const [editError, setEditError] = useState('');

  const filteredBalita = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return balitaList.filter((item) => {
      const matchSearch =
        !q ||
        item.nama_balita.toLowerCase().includes(q) ||
        item.nama_orang_tua.toLowerCase().includes(q);
      const matchGender =
        genderFilter === 'ALL' || item.jenis_kelamin === genderFilter;
      const umur = hitungUmurBulan(item.tanggal_lahir);
      let matchAge = true;
      if (ageFilter === '0-12') matchAge = umur <= 12;
      else if (ageFilter === '13-24') matchAge = umur >= 13 && umur <= 24;
      else if (ageFilter === '25-60') matchAge = umur >= 25;
      return matchSearch && matchGender && matchAge;
    });
  }, [balitaList, searchQuery, genderFilter, ageFilter]);

  const isFilterActive = genderFilter !== 'ALL' || ageFilter !== 'ALL';

  const navigateSafely = (routeNames, fallbackTitle, fallbackMessage, params) => {
    if (navigation && typeof navigation.navigate === 'function') {
      const stateRoutes = navigation.getState?.()?.routeNames || [];
      const matchedRoute = routeNames.find((name) => stateRoutes.includes(name));
      if (matchedRoute) {
        navigation.navigate(matchedRoute, params);
        return;
      }
    }
    showToast(fallbackMessage, 'info', { title: fallbackTitle });
  };

  const handleOpenEdit = (item) => {
    setSelectedBalita(null);
    setEditingBalita(item);
    setEditNama(item.nama_balita || '');
    setEditTglLahir(item.tanggal_lahir || '');
    setEditGender(item.jenis_kelamin === 'P' ? 'P' : 'L');
    setEditOrtu(item.nama_orang_tua || '');
    setEditPosyandu(item.nama_posyandu || POSYANDU_KADER.banjar);
    setEditError('');
  };

  const handleSaveEdit = () => {
    if (!editingBalita) return;
    const cleanNama = editNama.trim();
    const cleanTgl = editTglLahir.trim();
    const cleanOrtu = editOrtu.trim();

    if (cleanNama.length < 2) {
      const msg = 'Nama lengkap balita minimal 2 karakter.';
      setEditError(msg);
      showToast(msg, 'error');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanTgl)) {
      const msg = 'Format tanggal lahir harus YYYY-MM-DD (contoh: 2024-05-12).';
      setEditError(msg);
      showToast(msg, 'error');
      return;
    }
    const parsedDate = new Date(cleanTgl);
    if (Number.isNaN(parsedDate.getTime())) {
      const msg = 'Tanggal lahir tidak valid.';
      setEditError(msg);
      showToast(msg, 'error');
      return;
    }
    if (cleanOrtu.length < 2) {
      const msg = 'Nama orang tua / wali minimal 2 karakter.';
      setEditError(msg);
      showToast(msg, 'error');
      return;
    }

    updateBalita(editingBalita.id_balita, {
      nama_balita: cleanNama,
      tanggal_lahir: cleanTgl,
      jenis_kelamin: editGender,
      nama_orang_tua: cleanOrtu,
      ...(isBidan && editPosyandu ? { nama_posyandu: editPosyandu } : {}),
    });

    setEditingBalita(null);
    setEditError('');
    showToast('Informasi balita berhasil diperbarui', 'success');
  };

  const handleConfirmDelete = (item) => {
    setSelectedBalita(null);
    showConfirm({
      title: 'Hapus Data Balita?',
      message: `Yakin ingin menghapus data "${item.nama_balita}"? Seluruh riwayat kunjungan dan penimbangan balita ini juga akan dihapus secara permanen.`,
      confirmText: 'Ya, Hapus',
      cancelText: 'Batal',
      destructive: true,
      icon: 'trash-outline',
      onConfirm: () => {
        deleteBalita(item.id_balita);
        showToast('Data balita berhasil dihapus', 'success');
      },
    });
  };

  const handleOpenFormPendaftaran = () => {
    navigation.navigate('FormDaftar');
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setGenderFilter('ALL');
    setAgeFilter('ALL');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" backgroundColor={COLORS.background} />

      {/* Header (Figma node 1:412) */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.logoCircle}>
            <MaterialCommunityIcons
              name="hospital-building"
              size={18}
              color={COLORS.primary}
            />
          </View>
          <View>
            <Text style={styles.headerOrgName} numberOfLines={1}>
              Poskesdes Sesandan
            </Text>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Data Balita
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.avatarButton}
          onPress={() => navigation.navigate('ProfilScreen')}
          activeOpacity={0.8}
          accessibilityLabel="Akun Pengguna"
        >
          <Ionicons name="person-outline" size={16} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Konten Utama */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          isTablet && styles.scrollContentTablet,
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.contentInner, isTablet && styles.tabletInner]}>
          {/* Judul & Badge Tahun (Figma node 1:319) */}
        <View style={styles.pageIntro}>
          <View style={styles.pageTitleRow}>
            <Text style={styles.pageTitle}>Data Balita</Text>
            <View style={styles.yearBadge}>
              <Text style={styles.yearBadgeText}>Tahun 2026</Text>
            </View>
          </View>
          <Text style={styles.pageSubtitle}>
            Daftar balita terdaftar di Posyandu
          </Text>
        </View>

        {/* Pencarian & Tombol Filter (Figma node 1:327) */}
        <View style={styles.searchRow}>
          <View style={styles.searchInputWrapper}>
            <Ionicons
              name="search-outline"
              size={18}
              color={COLORS.textMuted}
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Cari nama balita..."
              placeholderTextColor="rgba(109, 121, 121, 0.7)"
              value={searchQuery}
              onChangeText={setSearchQuery}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => setSearchQuery('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons
                  name="close-circle"
                  size={18}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.filterButton,
              isFilterActive && styles.filterButtonActive,
            ]}
            onPress={() => setFilterModalVisible(true)}
            activeOpacity={0.8}
            accessibilityLabel="Filter kategori posyandu"
          >
            <MaterialCommunityIcons
              name="tune-variant"
              size={20}
              color={isFilterActive ? '#FFFFFF' : COLORS.primary}
            />
          </TouchableOpacity>
        </View>

        {/* Header Daftar */}
        <View style={styles.listHeaderRow}>
          <Text style={styles.listSectionTitle}>Daftar Balita</Text>
        </View>

        {/* Isi Daftar Balita atau Empty State */}
        {balitaList.length === 0 ? (
          <View style={styles.emptySection}>
            {/* Contoh Tata Letak Kartu Balita (Figma node 1:365) */}
            <View style={styles.skeletonHintHeader}>
              <View style={styles.skeletonHintLeft}>
                <Ionicons
                  name="eye-outline"
                  size={16}
                  color={COLORS.textSecondary}
                />
                <Text style={styles.skeletonHintTitle}>
                  CONTOH TATA LETAK{'\n'}KARTU BALITA
                </Text>
              </View>
              <Text style={styles.skeletonHintNote}>
                (Petunjuk tampilan{'\n'}saat terisi)
              </Text>
            </View>

            <View style={styles.skeletonCard}>
              <View style={styles.skeletonAvatar}>
                <MaterialCommunityIcons
                  name="baby-face-outline"
                  size={22}
                  color="#94A3B8"
                />
              </View>
              <View style={styles.skeletonLines}>
                <View style={styles.skeletonBarLong} />
                <View style={styles.skeletonSubRow}>
                  <View style={styles.skeletonPillMint} />
                  <View style={styles.skeletonBarShort} />
                </View>
                <View style={styles.skeletonBarMedium} />
              </View>
              <View style={styles.skeletonRight}>
                <View style={styles.skeletonBadgeMint} />
                <Ionicons name="chevron-forward" size={14} color="#94A3B8" />
              </View>
            </View>

            {/* Empty State Card (Figma node 1:390) */}
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <MaterialCommunityIcons
                  name="baby-face-outline"
                  size={34}
                  color={COLORS.primary}
                />
              </View>
              <Text style={styles.emptyTitle}>Belum ada balita terdaftar</Text>
              <Text style={styles.emptySubtitle}>
                Daftar balita di wilayah Poskesdes Sesandan belum terisi. Tekan
                tombol di bawah atau tombol (+) untuk mulai mendaftarkan balita
                baru.
              </Text>
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={handleOpenFormPendaftaran}
                activeOpacity={0.85}
              >
                <Ionicons name="person-add-outline" size={18} color="#FFFFFF" />
                <Text style={styles.primaryButtonText}>
                  Daftarkan Balita Baru
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : filteredBalita.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Ionicons
                name="search-outline"
                size={30}
                color={COLORS.primary}
              />
            </View>
            <Text style={styles.emptyTitle}>Balita tidak ditemukan</Text>
            <Text style={styles.emptySubtitle}>
              Tidak ada data balita yang sesuai dengan pencarian atau filter
              yang dipilih.
            </Text>
            <TouchableOpacity
              style={styles.secondaryResetBtn}
              onPress={handleResetFilters}
              activeOpacity={0.85}
            >
              <Text style={styles.secondaryResetBtnText}>
                Reset Pencarian & Filter
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.balitaListWrapper}>
            {filteredBalita.map((item) => {
              const isMale = item.jenis_kelamin === 'L';
              return (
                <View key={item.id_balita} style={styles.balitaCardWrap}>
                  <TouchableOpacity
                    style={styles.balitaCardMain}
                    onPress={() => setHistoryBalita(item)}
                    activeOpacity={0.8}
                  >
                    <View
                      style={[
                        styles.balitaAvatar,
                        isMale
                          ? styles.balitaAvatarMale
                          : styles.balitaAvatarFemale,
                      ]}
                    >
                      <MaterialCommunityIcons
                        name="baby-face-outline"
                        size={22}
                        color={isMale ? COLORS.primary : COLORS.femaleText}
                      />
                    </View>

                    <View style={styles.balitaInfo}>
                      <Text style={styles.balitaName} numberOfLines={1}>
                        {item.nama_balita}
                      </Text>
                      <View style={styles.balitaTagRow}>
                        <View
                          style={[
                            styles.jkChip,
                            isMale ? styles.jkChipMale : styles.jkChipFemale,
                          ]}
                        >
                          <Text
                            style={[
                              styles.jkChipText,
                              isMale
                                ? styles.jkChipTextMale
                                : styles.jkChipTextFemale,
                            ]}
                          >
                            {isMale ? 'L' : 'P'}
                          </Text>
                        </View>
                        <Text style={styles.balitaAgeText}>
                          {hitungUmurBulan(item.tanggal_lahir)} bln •{' '}
                          {formatTanggalLahirDisplay(item.tanggal_lahir)}
                        </Text>
                      </View>
                      <Text style={styles.balitaParentText} numberOfLines={1}>
                        Ortu: {item.nama_orang_tua} • {item.nama_posyandu}
                      </Text>
                    </View>

                    <View style={styles.balitaRight}>
                      <Ionicons
                        name="chevron-forward"
                        size={18}
                        color={COLORS.textMuted}
                      />
                    </View>
                  </TouchableOpacity>

                  <View style={styles.cardActionBar}>
                    <TouchableOpacity
                      style={styles.cardHistoryBtn}
                      onPress={() => setHistoryBalita(item)}
                      activeOpacity={0.8}
                      accessibilityLabel={`Lihat riwayat ${item.nama_balita}`}
                    >
                      <Ionicons
                        name="time-outline"
                        size={15}
                        color={COLORS.textSecondary}
                      />
                      <Text style={styles.cardHistoryBtnText}>Riwayat</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.cardEditBtn}
                      onPress={() => handleOpenEdit(item)}
                      activeOpacity={0.8}
                      accessibilityLabel={`Edit data ${item.nama_balita}`}
                    >
                      <Ionicons
                        name="create-outline"
                        size={15}
                        color={COLORS.primary}
                      />
                      <Text style={styles.cardEditBtnText}>Edit Identitas</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.cardDeleteBtn}
                      onPress={() => handleConfirmDelete(item)}
                      activeOpacity={0.8}
                      accessibilityLabel={`Hapus data ${item.nama_balita}`}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={15}
                        color={COLORS.danger}
                      />
                      <Text style={styles.cardDeleteBtnText}>Hapus</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}

            <TouchableOpacity
              style={[styles.primaryButton, styles.listBottomCta]}
              onPress={handleOpenFormPendaftaran}
              activeOpacity={0.85}
            >
              <Ionicons name="person-add-outline" size={18} color="#FFFFFF" />
              <Text style={styles.primaryButtonText}>
                Daftarkan Balita Baru
              </Text>
            </TouchableOpacity>
          </View>
        )}
        </View>
      </ScrollView>

      {/* Bottom Navigation Bar (Figma node 1:3257 — Tab aktif: Balita) */}
      {isBidan ? (
        <BidanNavBar activeTab="Balita" />
      ) : (
        <BottomNavBar activeTab="Balita" />
      )}

      {/* Modal Filter Kategori Balita */}
      <Modal
        visible={filterModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setFilterModalVisible(false)}
        >
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter Data Balita</Text>
              <TouchableOpacity onPress={() => setFilterModalVisible(false)}>
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.filterGroupLabel}>Jenis Kelamin</Text>
            <View style={styles.filterChipsRow}>
              {[
                { key: 'ALL', label: 'Semua' },
                { key: 'L', label: 'Laki-laki (L)' },
                { key: 'P', label: 'Perempuan (P)' },
              ].map((opt) => (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.filterChip,
                    genderFilter === opt.key && styles.filterChipActive,
                  ]}
                  onPress={() => setGenderFilter(opt.key)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      genderFilter === opt.key && styles.filterChipTextActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.filterGroupLabel}>Kelompok Umur</Text>
            <View style={styles.filterChipsRow}>
              {[
                { key: 'ALL', label: 'Semua Umur' },
                { key: '0-12', label: '0–12 Bulan' },
                { key: '13-24', label: '13–24 Bulan' },
                { key: '25-60', label: '25+ Bulan' },
              ].map((opt) => (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.filterChip,
                    ageFilter === opt.key && styles.filterChipActive,
                  ]}
                  onPress={() => setAgeFilter(opt.key)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      ageFilter === opt.key && styles.filterChipTextActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalGhostBtn}
                onPress={() => {
                  handleResetFilters();
                  setFilterModalVisible(false);
                }}
              >
                <Text style={styles.modalGhostBtnText}>Reset</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                onPress={() => setFilterModalVisible(false)}
              >
                <Text style={styles.modalPrimaryBtnText}>Terapkan</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Modal Detail Balita */}
      <Modal
        visible={Boolean(selectedBalita)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedBalita(null)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setSelectedBalita(null)}
        >
          {selectedBalita && (
            <Pressable style={styles.modalCard} onPress={() => {}}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {selectedBalita.nama_balita}
                </Text>
                <TouchableOpacity onPress={() => setSelectedBalita(null)}>
                  <Ionicons
                    name="close"
                    size={22}
                    color={COLORS.textSecondary}
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.detailGrid}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailKey}>Tanggal Lahir</Text>
                  <Text style={styles.detailVal}>
                    {formatTanggalLahirDisplay(selectedBalita.tanggal_lahir)} (
                    {hitungUmurBulan(selectedBalita.tanggal_lahir)} bulan)
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailKey}>Jenis Kelamin</Text>
                  <Text style={styles.detailVal}>
                    {selectedBalita.jenis_kelamin === 'L'
                      ? 'Laki-laki (L)'
                      : 'Perempuan (P)'}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailKey}>Orang Tua / Wali</Text>
                  <Text style={styles.detailVal}>
                    {selectedBalita.nama_orang_tua}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailKey}>Posyandu Terdaftar</Text>
                  <Text style={styles.detailVal}>
                    {selectedBalita.nama_posyandu}
                  </Text>
                </View>
              </View>

              {!isBidan && (
              <View style={styles.modalBtnRow}>
                <TouchableOpacity
                  style={styles.modalGhostBtn}
                  onPress={() => {
                    const target = selectedBalita;
                    setSelectedBalita(null);
                    navigation.navigate('GrafikKMS', { balita: target });
                  }}
                >
                  <Text style={styles.modalGhostBtnText}>Grafik KMS</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalPrimaryBtn}
                  onPress={() => {
                    const target = selectedBalita;
                    setSelectedBalita(null);
                    navigation.navigate('PencatatanKunjungan', { balita: target });
                  }}
                >
                  <Text style={styles.modalPrimaryBtnText}>
                    Catat Kunjungan
                  </Text>
                </TouchableOpacity>
              </View>
              )}
              <View style={styles.modalBtnRow}>
                <TouchableOpacity
                  style={styles.modalEditActionBtn}
                  onPress={() => handleOpenEdit(selectedBalita)}
                >
                  <Ionicons
                    name="create-outline"
                    size={16}
                    color={COLORS.primary}
                  />
                  <Text style={styles.modalGhostBtnText}>Edit Identitas</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalDeleteActionBtn}
                  onPress={() => handleConfirmDelete(selectedBalita)}
                >
                  <Ionicons
                    name="trash-outline"
                    size={16}
                    color={COLORS.danger}
                  />
                  <Text style={styles.modalDeleteActionText}>Hapus</Text>
                </TouchableOpacity>
              </View>
            </Pressable>
          )}
        </Pressable>
      </Modal>

      {/* Modal Edit Identitas Balita */}
      <Modal
        visible={Boolean(editingBalita)}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingBalita(null)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable
            style={styles.modalBackdropInner}
            onPress={() => setEditingBalita(null)}
          >
            <Pressable style={styles.editModalCard} onPress={() => {}}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Edit Identitas Balita</Text>
                <TouchableOpacity onPress={() => setEditingBalita(null)}>
                  <Ionicons
                    name="close"
                    size={22}
                    color={COLORS.textSecondary}
                  />
                </TouchableOpacity>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                <Text style={styles.editFieldLabel}>Nama Lengkap Balita *</Text>
                <TextInput
                  style={styles.editInput}
                  value={editNama}
                  onChangeText={(val) => {
                    setEditNama(val);
                    setEditError('');
                  }}
                  placeholder="Contoh: Ni Putu Ayu Lestari"
                  placeholderTextColor={COLORS.textMuted}
                />

                <Text style={styles.editFieldLabel}>
                  Tanggal Lahir (YYYY-MM-DD) *
                </Text>
                <TextInput
                  style={styles.editInput}
                  value={editTglLahir}
                  onChangeText={(val) => {
                    setEditTglLahir(val);
                    setEditError('');
                  }}
                  placeholder="2024-05-12"
                  placeholderTextColor={COLORS.textMuted}
                />

                <Text style={styles.editFieldLabel}>Jenis Kelamin *</Text>
                <View style={styles.genderSelectRow}>
                  {[
                    { key: 'L', label: 'Laki-laki (L)' },
                    { key: 'P', label: 'Perempuan (P)' },
                  ].map((opt) => {
                    const active = editGender === opt.key;
                    return (
                      <TouchableOpacity
                        key={opt.key}
                        style={[
                          styles.genderSelectBtn,
                          active && styles.genderSelectBtnActive,
                        ]}
                        onPress={() => setEditGender(opt.key)}
                        activeOpacity={0.85}
                      >
                        <Text
                          style={[
                            styles.genderSelectText,
                            active && styles.genderSelectTextActive,
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={styles.editFieldLabel}>
                  Nama Orang Tua / Wali *
                </Text>
                <TextInput
                  style={styles.editInput}
                  value={editOrtu}
                  onChangeText={(val) => {
                    setEditOrtu(val);
                    setEditError('');
                  }}
                  placeholder="Contoh: Ni Luh Sari"
                  placeholderTextColor={COLORS.textMuted}
                />

                <Text style={styles.editFieldLabel}>Posyandu Terdaftar</Text>
                {isBidan ? (
                  <View style={styles.filterChipsRow}>
                    {posyanduList.map((pos) => {
                      const active = editPosyandu === pos.banjar;
                      return (
                        <TouchableOpacity
                          key={pos.id_posyandu}
                          style={[
                            styles.filterChip,
                            active && styles.filterChipActive,
                          ]}
                          onPress={() => setEditPosyandu(pos.banjar)}
                        >
                          <Text
                            style={[
                              styles.filterChipText,
                              active && styles.filterChipTextActive,
                            ]}
                          >
                            {pos.banjar}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ) : (
                  <View style={styles.lockedField}>
                    <Text style={styles.lockedFieldText}>{editPosyandu}</Text>
                    <Ionicons
                      name="lock-closed-outline"
                      size={16}
                      color={COLORS.textMuted}
                    />
                  </View>
                )}

                {editError ? (
                  <Text style={styles.editErrorText}>{editError}</Text>
                ) : null}

                <View style={styles.modalBtnRow}>
                  <TouchableOpacity
                    style={styles.modalGhostBtn}
                    onPress={() => setEditingBalita(null)}
                  >
                    <Text style={styles.modalGhostBtnText}>Batal</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.modalPrimaryBtn}
                    onPress={handleSaveEdit}
                  >
                    <Text style={styles.modalPrimaryBtnText}>
                      Simpan Perubahan
                    </Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      <RiwayatKunjunganModal
        visible={Boolean(historyBalita)}
        balita={historyBalita}
        riwayatList={
          historyBalita
            ? kunjunganList.filter(
                (k) => String(k.id_balita) === String(historyBalita.id_balita)
              )
            : []
        }
        onClose={() => setHistoryBalita(null)}
        showKaderActions={!isBidan}
        onOpenGrafik={(balita) => {
          setHistoryBalita(null);
          navigation.navigate('GrafikKMS', { balita });
        }}
        onCatatKunjungan={(balita) => {
          setHistoryBalita(null);
          navigation.navigate('PencatatanKunjungan', { balita });
        }}
      />

    </SafeAreaView>
  );
}

const CARD_SHADOW = Platform.select({
  ios: {
    shadowColor: COLORS.shadowTeal,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
  },
  android: {
    elevation: 2,
  },
  default: {},
});

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    height: 64,
    paddingHorizontal: 16,
    backgroundColor: COLORS.background,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.borderSubtle,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  logoCircle: {
    width: 32,
    height: 32,
    borderRadius: 9999,
    backgroundColor: COLORS.mintLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerOrgName: {
    fontSize: 13,
    fontWeight: '400',
    lineHeight: 16.25,
    color: COLORS.primary,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 22.5,
    color: COLORS.textPrimary,
  },
  avatarButton: {
    width: 32,
    height: 32,
    borderRadius: 9999,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 136,
  },
  scrollContentTablet: {
    alignItems: 'center',
  },
  contentInner: {
    width: '100%',
    gap: 16,
  },
  tabletInner: {
    maxWidth: 760,
  },
  pageIntro: {
    gap: 4,
  },
  pageTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 30,
    letterSpacing: -0.55,
    color: COLORS.textPrimary,
  },
  yearBadge: {
    backgroundColor: COLORS.mintLight,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 9999,
  },
  yearBadgeText: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
    color: COLORS.primary,
  },
  pageSubtitle: {
    fontSize: 16,
    fontWeight: '400',
    lineHeight: 24,
    color: COLORS.textSecondary,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInputWrapper: {
    flex: 1,
    height: 48,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EEF2F1',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
      },
      android: {
        elevation: 1,
      },
      default: {},
    }),
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: COLORS.textPrimary,
    paddingVertical: 0,
  },
  filterButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.mintLight,
    alignItems: 'center',
    justifyContent: 'center',
    ...CARD_SHADOW,
  },
  filterButtonActive: {
    backgroundColor: COLORS.primary,
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: '#F1F5F4',
    ...CARD_SHADOW,
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  summaryLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  summaryDot: {
    width: 10,
    height: 10,
    borderRadius: 9999,
    backgroundColor: COLORS.primary,
  },
  summaryLabel: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  summaryOrgName: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
    color: COLORS.primary,
  },
  summaryCountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  summaryCountNumber: {
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 32,
    color: COLORS.textPrimary,
  },
  summaryCountUnit: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 26,
    color: COLORS.textSecondary,
  },
  genderPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 4,
    flexWrap: 'wrap',
  },
  genderPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.mintLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  genderPillSelected: {
    backgroundColor: COLORS.primary,
  },
  genderPillText: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
    color: COLORS.primaryDark,
  },
  genderPillTextSelected: {
    color: '#FFFFFF',
  },
  dotDivider: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.dotDivider,
  },
  listHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  listSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  demoToggleText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },
  emptySection: {
    gap: 12,
  },
  skeletonHintHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  skeletonHintLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  skeletonHintTitle: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
    letterSpacing: 0.65,
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
  },
  skeletonHintNote: {
    fontSize: 13,
    fontWeight: '500',
    fontStyle: 'italic',
    lineHeight: 18,
    color: COLORS.textSecondary,
    textAlign: 'right',
  },
  skeletonCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    opacity: 0.9,
    borderWidth: 1,
    borderColor: '#F1F5F4',
    ...CARD_SHADOW,
  },
  skeletonAvatar: {
    width: 48,
    height: 48,
    borderRadius: 9999,
    backgroundColor: COLORS.blueSkeleton,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skeletonLines: {
    flex: 1,
    gap: 8,
  },
  skeletonBarLong: {
    height: 16,
    width: 100,
    borderRadius: 6,
    backgroundColor: COLORS.blueSkeleton,
  },
  skeletonSubRow: {
    flexDirection: 'row',
    gap: 6,
  },
  skeletonPillMint: {
    height: 12,
    width: 32,
    borderRadius: 9999,
    backgroundColor: COLORS.mintSkeleton,
  },
  skeletonBarShort: {
    height: 12,
    width: 56,
    borderRadius: 6,
    backgroundColor: COLORS.blueSkeleton,
  },
  skeletonBarMedium: {
    height: 12,
    width: 83,
    borderRadius: 6,
    backgroundColor: COLORS.blueSkeleton,
  },
  skeletonRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  skeletonBadgeMint: {
    height: 20,
    width: 56,
    borderRadius: 9999,
    backgroundColor: COLORS.mintSkeleton,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F4',
    ...CARD_SHADOW,
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 9999,
    backgroundColor: COLORS.mintLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 26,
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 15,
    fontWeight: '400',
    lineHeight: 24,
    color: COLORS.textSecondary,
    textAlign: 'center',
    maxWidth: 290,
    marginBottom: 24,
  },
  primaryButton: {
    height: 48,
    minHeight: 48,
    width: '100%',
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.12,
        shadowRadius: 6,
      },
      android: {
        elevation: 3,
      },
      default: {},
    }),
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
    color: '#FFFFFF',
  },
  secondaryResetBtn: {
    height: 44,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: COLORS.mintLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryResetBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  balitaListWrapper: {
    gap: 10,
  },
  balitaCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#F1F5F4',
    ...CARD_SHADOW,
  },
  balitaAvatar: {
    width: 48,
    height: 48,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  balitaAvatarMale: {
    backgroundColor: COLORS.mintLight,
  },
  balitaAvatarFemale: {
    backgroundColor: COLORS.femaleSoft,
  },
  balitaInfo: {
    flex: 1,
    gap: 4,
  },
  balitaName: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 20,
    color: COLORS.textPrimary,
  },
  balitaTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  jkChip: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 9999,
  },
  jkChipMale: {
    backgroundColor: COLORS.mintLight,
  },
  jkChipFemale: {
    backgroundColor: COLORS.femaleSoft,
  },
  jkChipText: {
    fontSize: 11,
    fontWeight: '600',
  },
  jkChipTextMale: {
    color: COLORS.primaryDark,
  },
  jkChipTextFemale: {
    color: COLORS.femaleText,
  },
  balitaAgeText: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  balitaParentText: {
    fontSize: 13,
    fontWeight: '400',
    color: COLORS.textSecondary,
  },
  balitaRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  posyanduChip: {
    backgroundColor: COLORS.mintLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  posyanduChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
  },
  listBottomCta: {
    marginTop: 6,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 28, 42, 0.45)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    gap: 12,
  },
  formModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    maxHeight: '88%',
    gap: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
    flexShrink: 1,
  },
  filterGroupLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  filterChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9999,
    backgroundColor: COLORS.mintLight,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primaryDark,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  modalGhostBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.mintLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalGhostBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  modalPrimaryBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalPrimaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  detailGrid: {
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  detailRow: {
    gap: 2,
  },
  detailKey: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  detailVal: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  formTag: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: 2,
  },
  formInfoBox: {
    backgroundColor: COLORS.mintLight,
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  formInfoText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.primaryDark,
  },
  formErrorBox: {
    backgroundColor: COLORS.dangerSoft,
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  formErrorText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.danger,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 6,
    marginTop: 8,
  },
  textField: {
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    paddingHorizontal: 12,
    fontSize: 15,
    color: COLORS.textPrimary,
    backgroundColor: '#FFFFFF',
  },
  dateFieldWrapper: {
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  dateTextField: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  genderSelectRow: {
    flexDirection: 'row',
    gap: 10,
  },
  genderSelectBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
  },
  genderSelectBtnActive: {
    backgroundColor: COLORS.primary,
  },
  genderSelectText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  genderSelectTextActive: {
    color: '#FFFFFF',
  },
  lockedField: {
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    paddingHorizontal: 12,
    backgroundColor: COLORS.surfaceSubtle,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lockedFieldText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  lockedHelper: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  formBtnStack: {
    gap: 8,
    marginTop: 18,
    marginBottom: 6,
  },
  cancelFormBtn: {
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelFormText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  balitaCardWrap: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    overflow: 'hidden',
    ...CARD_SHADOW,
  },
  balitaCardMain: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  cardActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: COLORS.surfaceSubtle,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.borderSubtle,
  },
  cardHistoryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  cardHistoryBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  cardEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.mintLight,
  },
  cardEditBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  cardDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.dangerSoft,
  },
  cardDeleteBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.danger,
  },
  modalEditActionBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    backgroundColor: COLORS.mintLight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  modalDeleteActionBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    backgroundColor: COLORS.dangerSoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  modalDeleteActionText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.danger,
  },
  modalBackdropInner: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  editModalCard: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '85%',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    gap: 10,
  },
  editFieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 12,
    marginBottom: 6,
  },
  editInput: {
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    backgroundColor: COLORS.surfaceSubtle,
    paddingHorizontal: 12,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  editErrorText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.danger,
    marginTop: 10,
  },
});