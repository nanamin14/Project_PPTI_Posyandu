import React, { useMemo, useState } from 'react';
import {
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
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

const COLORS = {
  background: '#FFFFFF',
  containerBg: '#F8F9FF',
  surfaceSubtle: '#F7F9FA',
  slateSoft: '#F1F5F9',
  blueSoft: '#E6EEFF',
  primary: '#006768',
  primaryDark: '#1D686A',
  mintLight: '#D5EDE8',
  textPrimary: '#121C2A',
  textSecondary: '#3D4949',
  textMuted: '#6D7979',
  borderSubtle: '#E2ECEA',
};

/**
 * Komponen reusable Data Table & Filter (adaptasi mobile-first dari Figma node 4:78).
 * Di layar HP (< 680px), data otomatis dirender sebagai daftar kartu responsif agar tidak terpotong;
 * pengguna atau layar tablet (>= 680px) juga bisa melihat mode tabel dalam ScrollView horizontal.
 */
export default function DataTableFilter({
  headerTitle,
  headerBadgeText,
  searchValue = '',
  onSearchChange,
  searchPlaceholder = 'Cari data...',
  showSearch = true,
  filters = [],
  onResetFilters,
  columns = [],
  data = [],
  keyExtractor = (item, idx) => String(item?.id ?? idx),
  renderMobileCard,
  renderTableRow,
  emptyTitle = 'Belum Ada Data',
  emptyDescription = 'Belum ada data yang tersedia untuk ditampilkan.',
  emptyIcon = 'database-off-outline',
  emptyActionLabel,
  onEmptyAction,
  pageSize = 6,
  footerEntityLabel = 'data',
}) {
  const { width } = useWindowDimensions();
  const isWide = width >= 680;

  const [viewMode, setViewMode] = useState(isWide ? 'table' : 'cards');
  const [activePicker, setActivePicker] = useState(null);
  const [page, setPage] = useState(1);

  const effectiveMode = isWide && viewMode === 'table' ? 'table' : viewMode;

  const totalItems = data.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);

  const pagedData = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return data.slice(start, start + pageSize);
  }, [data, safePage, pageSize]);

  const hasActiveFilter =
    Boolean(searchValue?.trim()) ||
    filters.some((f) => f.value && f.value !== 'ALL');

  const handlePrev = () => setPage((p) => Math.max(1, p - 1));
  const handleNext = () => setPage((p) => Math.min(totalPages, p + 1));

  return (
    <View style={styles.container}>
      {headerTitle ? (
        <View style={styles.topHeaderBar}>
          <View style={styles.topHeaderLeft}>
            <MaterialCommunityIcons
              name="table-large"
              size={18}
              color={COLORS.primary}
            />
            <Text style={styles.topHeaderTitle} numberOfLines={1}>
              {headerTitle}
            </Text>
          </View>
          {headerBadgeText ? (
            <View style={styles.headerBadgePill}>
              <Text style={styles.headerBadgeText}>{headerBadgeText}</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Filter & Search Section */}
      {(showSearch || filters.length > 0) && (
        <View style={styles.filterSection}>
          {showSearch && (
            <View style={styles.searchBox}>
              <Ionicons
                name="search-outline"
                size={18}
                color={COLORS.textMuted}
              />
              <TextInput
                style={styles.searchInput}
                placeholder={searchPlaceholder}
                placeholderTextColor={COLORS.textMuted}
                value={searchValue}
                onChangeText={(txt) => {
                  setPage(1);
                  onSearchChange?.(txt);
                }}
              />
              {searchValue ? (
                <TouchableOpacity
                  onPress={() => {
                    setPage(1);
                    onSearchChange?.('');
                  }}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons
                    name="close-circle"
                    size={18}
                    color={COLORS.textMuted}
                  />
                </TouchableOpacity>
              ) : null}
            </View>
          )}

          <View style={styles.filterControlsRow}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterScrollContent}
            >
              {filters.map((filter) => {
                const selectedOpt = filter.options?.find(
                  (o) => o.value === filter.value
                );
                const isFiltered = filter.value && filter.value !== 'ALL';
                return (
                  <TouchableOpacity
                    key={filter.key}
                    style={[
                      styles.filterSelectBtn,
                      isFiltered && styles.filterSelectBtnActive,
                    ]}
                    onPress={() => setActivePicker(filter)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.filterSelectText,
                        isFiltered && styles.filterSelectTextActive,
                      ]}
                      numberOfLines={1}
                    >
                      {selectedOpt ? selectedOpt.label : filter.label}
                    </Text>
                    <Ionicons
                      name="chevron-down"
                      size={15}
                      color={isFiltered ? '#FFFFFF' : COLORS.textPrimary}
                    />
                  </TouchableOpacity>
                );
              })}

              {hasActiveFilter && onResetFilters ? (
                <TouchableOpacity
                  style={styles.resetFilterBtn}
                  onPress={() => {
                    setPage(1);
                    onResetFilters();
                  }}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="refresh-outline"
                    size={16}
                    color={COLORS.primary}
                  />
                  <Text style={styles.resetFilterText}>Reset</Text>
                </TouchableOpacity>
              ) : null}
            </ScrollView>

            {columns.length > 0 && renderTableRow && renderMobileCard && (
              <TouchableOpacity
                style={styles.modeToggleBtn}
                onPress={() =>
                  setViewMode((m) => (m === 'cards' ? 'table' : 'cards'))
                }
                activeOpacity={0.8}
                accessibilityLabel="Ubah mode tampilan tabel atau kartu"
              >
                <Ionicons
                  name={
                    effectiveMode === 'cards'
                      ? 'list-outline'
                      : 'grid-outline'
                  }
                  size={17}
                  color={COLORS.primary}
                />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Body: Empty State or Cards / Horizontal Table */}
      {totalItems === 0 ? (
        <View style={styles.emptyBox}>
          <View style={styles.emptyIconCircle}>
            <MaterialCommunityIcons
              name={emptyIcon}
              size={30}
              color={COLORS.primary}
            />
          </View>
          <Text style={styles.emptyTitle}>{emptyTitle}</Text>
          <Text style={styles.emptyDesc}>{emptyDescription}</Text>
          {emptyActionLabel && onEmptyAction ? (
            <TouchableOpacity
              style={styles.emptyActionBtn}
              onPress={onEmptyAction}
              activeOpacity={0.85}
            >
              <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
              <Text style={styles.emptyActionText}>{emptyActionLabel}</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : effectiveMode === 'table' && renderTableRow ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator
          style={styles.horizontalTableScroll}
        >
          <View style={styles.tableWrapper}>
            <View style={styles.tableHeaderRow}>
              {columns.map((col) => (
                <View
                  key={col.key}
                  style={[
                    styles.tableHeaderCell,
                    { width: col.width || 120 },
                    col.align === 'center' && styles.alignCenter,
                    col.align === 'right' && styles.alignEnd,
                  ]}
                >
                  <Text style={styles.tableHeaderText}>{col.title}</Text>
                </View>
              ))}
            </View>
            {pagedData.map((item, idx) => (
              <View key={keyExtractor(item, idx)}>
                {renderTableRow(item, (safePage - 1) * pageSize + idx)}
              </View>
            ))}
          </View>
        </ScrollView>
      ) : (
        <View style={styles.cardsStack}>
          {pagedData.map((item, idx) => (
            <View key={keyExtractor(item, idx)}>
              {renderMobileCard?.(item, (safePage - 1) * pageSize + idx)}
            </View>
          ))}
        </View>
      )}

      {/* Footer Pagination */}
      <View style={styles.footerRow}>
        <Text style={styles.footerCountText}>
          Menampilkan {pagedData.length} dari {totalItems} {footerEntityLabel}
        </Text>

        <View style={styles.paginationControls}>
          <TouchableOpacity
            style={[styles.pageBtn, safePage <= 1 && styles.pageBtnDisabled]}
            onPress={handlePrev}
            disabled={safePage <= 1}
          >
            <Text
              style={[
                styles.pageBtnText,
                safePage <= 1 && styles.pageBtnTextDisabled,
              ]}
            >
              Sebelumnya
            </Text>
          </TouchableOpacity>

          <Text style={styles.pageIndicator}>
            Hal {safePage}/{totalPages}
          </Text>

          <TouchableOpacity
            style={[
              styles.pageBtn,
              safePage >= totalPages && styles.pageBtnDisabled,
            ]}
            onPress={handleNext}
            disabled={safePage >= totalPages}
          >
            <Text
              style={[
                styles.pageBtnText,
                safePage >= totalPages && styles.pageBtnTextDisabled,
              ]}
            >
              Selanjutnya
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Filter Option Picker Modal */}
      <Modal
        visible={Boolean(activePicker)}
        transparent
        animationType="fade"
        onRequestClose={() => setActivePicker(null)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setActivePicker(null)}
        >
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {activePicker?.label || 'Pilih Filter'}
              </Text>
              <TouchableOpacity onPress={() => setActivePicker(null)}>
                <Ionicons name="close" size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalOptionsList}>
              {(activePicker?.options || []).map((opt) => {
                const isSelected = activePicker?.value === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    style={[
                      styles.modalOptionBtn,
                      isSelected && styles.modalOptionBtnActive,
                    ]}
                    onPress={() => {
                      setPage(1);
                      activePicker?.onChange?.(opt.value);
                      setActivePicker(null);
                    }}
                  >
                    <Text
                      style={[
                        styles.modalOptionText,
                        isSelected && styles.modalOptionTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                    {isSelected && (
                      <Ionicons
                        name="checkmark-circle"
                        size={18}
                        color={COLORS.primary}
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const CARD_SHADOW = Platform.select({
  ios: {
    shadowColor: '#0F8B8D',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  android: { elevation: 2 },
  default: {},
});

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.containerBg,
    borderRadius: 14,
    padding: 14,
    gap: 14,
    borderWidth: 1,
    borderColor: '#E9EEF5',
    ...CARD_SHADOW,
  },
  topHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingBottom: 2,
  },
  topHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  topHeaderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    flexShrink: 1,
  },
  headerBadgePill: {
    backgroundColor: COLORS.blueSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  headerBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  filterSection: {
    gap: 10,
  },
  searchBox: {
    height: 46,
    backgroundColor: COLORS.background,
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
    paddingVertical: 0,
  },
  filterControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterScrollContent: {
    gap: 8,
    paddingRight: 4,
    alignItems: 'center',
  },
  filterSelectBtn: {
    height: 40,
    backgroundColor: COLORS.background,
    borderRadius: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  filterSelectBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterSelectText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
    maxWidth: 170,
  },
  filterSelectTextActive: {
    color: '#FFFFFF',
  },
  resetFilterBtn: {
    height: 40,
    backgroundColor: COLORS.blueSoft,
    borderRadius: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  resetFilterText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  modeToggleBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardsStack: {
    gap: 10,
  },
  horizontalTableScroll: {
    borderRadius: 10,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  tableWrapper: {
    minWidth: '100%',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.slateSoft,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  tableHeaderCell: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    justifyContent: 'center',
  },
  tableHeaderText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
  },
  alignCenter: {
    alignItems: 'center',
  },
  alignEnd: {
    alignItems: 'flex-end',
  },
  emptyBox: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 32,
    alignItems: 'center',
    gap: 8,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 9999,
    backgroundColor: COLORS.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textSecondary,
    textAlign: 'center',
    maxWidth: 320,
  },
  emptyActionBtn: {
    marginTop: 8,
    height: 44,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  emptyActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  footerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 4,
  },
  footerCountText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  paginationControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pageBtn: {
    backgroundColor: COLORS.background,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  pageBtnDisabled: {
    opacity: 0.45,
  },
  pageBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  pageBtnTextDisabled: {
    color: COLORS.textMuted,
  },
  pageIndicator: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
    paddingHorizontal: 4,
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
    maxHeight: '70%',
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  modalOptionsList: {
    maxHeight: 280,
  },
  modalOptionBtn: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceSubtle,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  modalOptionBtnActive: {
    backgroundColor: '#E6F4F1',
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  modalOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  modalOptionTextActive: {
    color: COLORS.primary,
  },
});
