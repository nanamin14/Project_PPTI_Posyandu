import React from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  formatTanggalLahirDisplay,
  hitungUmurBulan,
} from '../context/PosyanduContext';

const COLORS = {
  background: '#FFFFFF',
  surface: '#F7F9FA',
  primary: '#006768',
  mintLight: '#E6F4F1',
  emerald: '#059669',
  emeraldSoft: '#ECFDF5',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  danger: '#BA1A1A',
  dangerSoft: '#FEF2F2',
  femaleSoft: '#FCE7F3',
  femaleText: '#9D174D',
  textPrimary: '#121C2A',
  textSecondary: '#3D4949',
  textMuted: '#64748B',
  borderSubtle: '#E2ECEA',
};

function getStatusBadgeTheme(status = '', perluPerhatian = false) {
  const st = String(status || '').toLowerCase();
  if (
    st.includes('bgm') ||
    st.includes('rujuk') ||
    st.includes('stunting') ||
    st.includes('buruk')
  ) {
    return { bg: COLORS.dangerSoft, text: COLORS.danger };
  }
  if (
    st.includes('waspada') ||
    st.includes('pantau') ||
    st.includes('kurang') ||
    perluPerhatian
  ) {
    return { bg: COLORS.warningSoft, text: COLORS.warning };
  }
  if (st.includes('tidak hadir')) {
    return { bg: '#F1F5F9', text: '#475569' };
  }
  return { bg: COLORS.emeraldSoft, text: COLORS.emerald };
}

export default function RiwayatKunjunganModal({
  visible,
  balita,
  riwayatList = [],
  onClose,
  onOpenGrafik,
  onCatatKunjungan,
  showKaderActions = true,
}) {
  if (!balita) return null;

  const isMale = balita.jenis_kelamin === 'L';
  const umur = balita.tanggal_lahir
    ? hitungUmurBulan(balita.tanggal_lahir)
    : balita.umur_bulan ?? '-';

  // Urutkan terbaru di atas secara kronologis (tanggal + waktu_catat)
  const sortedRiwayat = [...riwayatList].sort((a, b) => {
    const keyA = `${a.tanggal || ''} ${a.waktu_catat || ''}`;
    const keyB = `${b.tanggal || ''} ${b.waktu_catat || ''}`;
    return keyB.localeCompare(keyA);
  });

  return (
    <Modal
      visible={Boolean(visible)}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          {/* Header Modal */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View
                style={[
                  styles.avatar,
                  isMale ? styles.avatarMale : styles.avatarFemale,
                ]}
              >
                <MaterialCommunityIcons
                  name="baby-face-outline"
                  size={22}
                  color={isMale ? COLORS.primary : COLORS.femaleText}
                />
              </View>
              <View style={styles.flexOne}>
                <Text style={styles.title} numberOfLines={1}>
                  {balita.nama_balita}
                </Text>
                <Text style={styles.subtitle} numberOfLines={1}>
                  {isMale ? 'Laki-laki (L)' : 'Perempuan (P)'} • {umur} bln
                  {balita.tanggal_lahir
                    ? ` • Lahir ${formatTanggalLahirDisplay(balita.tanggal_lahir)}`
                    : ''}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityLabel="Tutup riwayat kunjungan"
            >
              <Ionicons name="close" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Info Singkat Balita */}
          <View style={styles.infoBanner}>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Orang Tua / Wali</Text>
              <Text style={styles.infoValue} numberOfLines={1}>
                {balita.nama_orang_tua || '-'}
              </Text>
            </View>
            <View style={styles.infoDivider} />
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Posyandu</Text>
              <Text style={styles.infoValue} numberOfLines={1}>
                {balita.nama_posyandu || 'Poskesdes Sesandan'}
              </Text>
            </View>
            <View style={styles.infoDivider} />
            <View style={styles.infoItemSmall}>
              <Text style={styles.infoLabel}>Riwayat</Text>
              <Text style={styles.infoCount}>{sortedRiwayat.length}x</Text>
            </View>
          </View>

          {/* Daftar Riwayat Kunjungan Kronologis */}
          <Text style={styles.sectionHeading}>
            Riwayat Kunjungan &amp; Pengukuran
          </Text>

          <ScrollView
            style={styles.listScroll}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          >
            {sortedRiwayat.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons
                  name="clipboard-outline"
                  size={28}
                  color={COLORS.textMuted}
                />
                <Text style={styles.emptyTitle}>Belum ada riwayat kunjungan</Text>
                <Text style={styles.emptyDesc}>
                  Hasil penimbangan dan pemeriksaan balita ini akan tampil di
                  sini setelah dicatat oleh Kader.
                </Text>
              </View>
            ) : (
              sortedRiwayat.map((rec, idx) => {
                const badge = getStatusBadgeTheme(
                  rec.status_gizi,
                  rec.perlu_perhatian
                );
                const isLatest = idx === 0;
                const layananList = Array.isArray(rec.imunisasi_vitamin)
                  ? rec.imunisasi_vitamin
                  : [];

                return (
                  <View
                    key={rec.id_kunjungan || `${rec.tanggal}-${idx}`}
                    style={[
                      styles.visitCard,
                      isLatest && styles.visitCardLatest,
                    ]}
                  >
                    <View style={styles.visitTopRow}>
                      <View style={styles.dateRow}>
                        <Ionicons
                          name="calendar-outline"
                          size={14}
                          color={COLORS.primary}
                        />
                        <Text style={styles.visitDate}>
                          {rec.tanggalDisplay || rec.tanggal || '-'}
                        </Text>
                        {rec.waktu_catat ? (
                          <Text style={styles.visitTime}>
                            • {rec.waktu_catat} WITA
                          </Text>
                        ) : null}
                        {isLatest ? (
                          <View style={styles.latestTag}>
                            <Text style={styles.latestTagText}>Terbaru</Text>
                          </View>
                        ) : null}
                      </View>
                    </View>

                    {/* Status Gizi & Rujukan */}
                    <View style={styles.badgesRow}>
                      <View
                        style={[
                          styles.statusPill,
                          { backgroundColor: badge.bg },
                        ]}
                      >
                        <Text
                          style={[styles.statusPillText, { color: badge.text }]}
                        >
                          {rec.status_gizi ||
                            (rec.hadir === 0 ? 'Tidak Hadir' : 'Gizi Baik')}
                        </Text>
                      </View>

                      {rec.perlu_perhatian ? (
                        <View style={styles.rujukPill}>
                          <Ionicons
                            name="alert-circle"
                            size={12}
                            color={COLORS.danger}
                          />
                          <Text style={styles.rujukPillText}>
                            Perlu Perhatian / Rujuk Meja 5
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    {/* Grid Pengukuran Antropometri */}
                    {rec.hadir !== 0 ? (
                      <View style={styles.metricsGrid}>
                        <View style={styles.metricBox}>
                          <Text style={styles.metricLabel}>BB</Text>
                          <Text style={styles.metricVal}>
                            {rec.berat_badan ? `${rec.berat_badan} kg` : '-'}
                          </Text>
                        </View>
                        <View style={styles.metricBox}>
                          <Text style={styles.metricLabel}>TB / PB</Text>
                          <Text style={styles.metricVal}>
                            {rec.tinggi_badan ? `${rec.tinggi_badan} cm` : '-'}
                          </Text>
                        </View>
                        <View style={styles.metricBox}>
                          <Text style={styles.metricLabel}>LiK</Text>
                          <Text style={styles.metricVal}>
                            {rec.lingkar_kepala
                              ? `${rec.lingkar_kepala} cm`
                              : '-'}
                          </Text>
                        </View>
                        <View style={styles.metricBox}>
                          <Text style={styles.metricLabel}>LiLA</Text>
                          <Text style={styles.metricVal}>
                            {rec.lingkar_lengan
                              ? `${rec.lingkar_lengan} cm`
                              : '-'}
                          </Text>
                        </View>
                      </View>
                    ) : null}

                    {/* Vitamin / Imunisasi */}
                    {layananList.length > 0 ? (
                      <View style={styles.layananWrap}>
                        {layananList.map((item) => (
                          <View key={item} style={styles.layananChip}>
                            <Ionicons
                              name="medkit-outline"
                              size={11}
                              color={COLORS.primary}
                            />
                            <Text style={styles.layananChipText}>{item}</Text>
                          </View>
                        ))}
                      </View>
                    ) : null}

                    {/* Catatan */}
                    {rec.catatan ? (
                      <Text style={styles.catatanText}>
                        Catatan: {rec.catatan}
                      </Text>
                    ) : null}
                  </View>
                );
              })
            )}
          </ScrollView>

          {/* Footer Aksi */}
          {showKaderActions && (onOpenGrafik || onCatatKunjungan) ? (
            <View style={styles.footerRow}>
              {onOpenGrafik ? (
                <TouchableOpacity
                  style={styles.secondaryBtn}
                  onPress={() => onOpenGrafik(balita)}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="trending-up-outline"
                    size={16}
                    color={COLORS.primary}
                  />
                  <Text style={styles.secondaryBtnText}>Grafik KMS</Text>
                </TouchableOpacity>
              ) : null}
              {onCatatKunjungan ? (
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() => onCatatKunjungan(balita)}
                  activeOpacity={0.85}
                >
                  <Ionicons name="add-circle-outline" size={16} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText}>Catat Kunjungan</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : (
            <TouchableOpacity
              style={styles.closeFullBtn}
              onPress={onClose}
              activeOpacity={0.85}
            >
              <Text style={styles.closeFullBtnText}>Tutup</Text>
            </TouchableOpacity>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 28, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '88%',
    backgroundColor: COLORS.background,
    borderRadius: 18,
    padding: 18,
    gap: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.18,
        shadowRadius: 16,
      },
      android: { elevation: 8 },
      web: {
        boxShadow: '0px 12px 32px rgba(15, 23, 42, 0.22)',
      },
    }),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  flexOne: {
    flex: 1,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarMale: {
    backgroundColor: COLORS.mintLight,
  },
  avatarFemale: {
    backgroundColor: COLORS.femaleSoft,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    gap: 10,
  },
  infoItem: {
    flex: 1,
  },
  infoItemSmall: {
    alignItems: 'center',
    minWidth: 46,
  },
  infoDivider: {
    width: 1,
    height: 26,
    backgroundColor: COLORS.borderSubtle,
  },
  infoLabel: {
    fontSize: 10.5,
    color: COLORS.textMuted,
  },
  infoValue: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  infoCount: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 1,
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  listScroll: {
    maxHeight: 360,
  },
  listContent: {
    gap: 10,
    paddingBottom: 4,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    gap: 6,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  emptyDesc: {
    fontSize: 12.5,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
  visitCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    gap: 8,
  },
  visitCardLatest: {
    backgroundColor: '#FFFFFF',
    borderColor: '#99D5CE',
  },
  visitTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
  },
  visitDate: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  visitTime: {
    fontSize: 11.5,
    color: COLORS.textMuted,
  },
  latestTag: {
    backgroundColor: COLORS.mintLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  latestTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  rujukPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.dangerSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  rujukPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.danger,
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: 6,
  },
  metricBox: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.borderSubtle,
  },
  metricLabel: {
    fontSize: 10,
    color: COLORS.textMuted,
  },
  metricVal: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 1,
  },
  layananWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  layananChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.mintLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  layananChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
  },
  catatanText: {
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.textSecondary,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  secondaryBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.mintLight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  secondaryBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
  primaryBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  primaryBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  closeFullBtn: {
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  closeFullBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
});
