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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const COLORS = {
  background: '#FFFFFF',
  surface: '#F7F9FA',
  inputBg: '#F8F9FF',
  primary: '#006768',
  primaryDark: '#1D686A',
  mintLight: '#E6F4F1',
  mintBorder: '#B7DFD8',
  textPrimary: '#121C2A',
  textSecondary: '#3D4949',
  textMuted: '#64748B',
  placeholder: 'rgba(109, 121, 121, 0.7)',
  danger: '#BA1A1A',
  dangerBorder: '#EF4444',
  dangerSoft: '#FEF2F2',
  borderSubtle: '#E2ECEA',
};

const BULAN_INDO = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const BULAN_SINGKAT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const HARI_SINGKAT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function formatDateToSlash(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()}`;
}

export function isoToSlashDate(isoStr) {
  const s = String(isoStr || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [yyyy, mm, dd] = s.split('-');
    return `${dd}/${mm}/${yyyy}`;
  }
  return s;
}

function parseValueToDate(raw) {
  const s = String(raw || '').trim();
  let y;
  let m;
  let d;
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) {
    [d, m, y] = s.split('/').map(Number);
  } else if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    [y, m, d] = s.split('-').map(Number);
  } else {
    return null;
  }
  const dt = new Date(y, m - 1, d);
  if (
    dt.getFullYear() === y &&
    dt.getMonth() === m - 1 &&
    dt.getDate() === d
  ) {
    return dt;
  }
  return null;
}

function autoFormatSlashInput(nextText, prevText) {
  // Saat menghapus (backspace), jangan memaksa tambah '/' agar tidak macet
  if (nextText.length < (prevText || '').length) {
    return nextText;
  }
  const digits = nextText.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function startOfDay(dt) {
  return new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
}

/**
 * Komponen Input Tanggal Universal (Web + Android + iOS):
 * - Input teks manual DD/MM/YYYY dengan auto-slash halus (tidak macet saat backspace)
 * - Tombol ikon kalender aktif yang membuka Modal Kalender Interaktif bertema #006768
 * - Navigasi bulan (< >), pemilih cepat Bulan & Tahun (hingga 10 tahun ke belakang),
 *   dan pembatasan maxDate (default hari ini untuk Tanggal Lahir).
 */
export default function DatePickerInput({
  value = '',
  onChangeText,
  placeholder = 'DD/MM/YYYY',
  hasError = false,
  maxDate,
  yearsBack = 10,
  modalTitle = 'Pilih Tanggal Lahir',
  containerStyle,
}) {
  const effectiveMaxDate = useMemo(
    () => startOfDay(maxDate instanceof Date ? maxDate : new Date()),
    [maxDate]
  );

  const today = useMemo(() => startOfDay(new Date()), []);
  const selectedDate = useMemo(() => parseValueToDate(value), [value]);

  const [modalVisible, setModalVisible] = useState(false);
  const [viewYear, setViewYear] = useState(
    (selectedDate || effectiveMaxDate).getFullYear()
  );
  const [viewMonth, setViewMonth] = useState(
    (selectedDate || effectiveMaxDate).getMonth()
  );
  const [pickerMode, setPickerMode] = useState('calendar'); // 'calendar' | 'monthYear'

  const yearList = useMemo(() => {
    const maxY = effectiveMaxDate.getFullYear();
    const minY = maxY - Math.max(6, yearsBack);
    const list = [];
    for (let y = maxY; y >= minY; y -= 1) {
      list.push(y);
    }
    return list;
  }, [effectiveMaxDate, yearsBack]);

  const handleOpenCalendar = () => {
    const base = selectedDate || effectiveMaxDate;
    setViewYear(base.getFullYear());
    setViewMonth(base.getMonth());
    setPickerMode('calendar');
    setModalVisible(true);
  };

  const handleManualChange = (text) => {
    const formatted = autoFormatSlashInput(text, value);
    onChangeText?.(formatted);
  };

  const handlePrevMonth = () => {
    const minY = yearList[yearList.length - 1];
    if (viewMonth === 0) {
      if (viewYear > minY) {
        setViewYear(viewYear - 1);
        setViewMonth(11);
      }
    } else {
      setViewMonth(viewMonth - 1);
    }
  };

  const canGoNextMonth = useMemo(() => {
    const nextMonthStart = new Date(viewYear, viewMonth + 1, 1);
    return nextMonthStart <= effectiveMaxDate;
  }, [viewYear, viewMonth, effectiveMaxDate]);

  const handleNextMonth = () => {
    if (!canGoNextMonth) return;
    if (viewMonth === 11) {
      setViewYear(viewYear + 1);
      setViewMonth(0);
    } else {
      setViewMonth(viewMonth + 1);
    }
  };

  // Bangun grid 6x7 (42 sel) untuk kalender bulan aktif
  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay(); // 0=Min
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];

    for (let i = 0; i < firstDayOfWeek; i += 1) {
      cells.push({ empty: true, key: `empty-start-${i}` });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const cellDate = new Date(viewYear, viewMonth, d);
      const isDisabled = cellDate > effectiveMaxDate;
      const isSelected =
        selectedDate &&
        selectedDate.getFullYear() === viewYear &&
        selectedDate.getMonth() === viewMonth &&
        selectedDate.getDate() === d;
      const isToday =
        today.getFullYear() === viewYear &&
        today.getMonth() === viewMonth &&
        today.getDate() === d;
      cells.push({
        empty: false,
        day: d,
        date: cellDate,
        isDisabled,
        isSelected,
        isToday,
        key: `${viewYear}-${viewMonth}-${d}`,
      });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ empty: true, key: `empty-end-${cells.length}` });
    }
    return cells;
  }, [viewYear, viewMonth, effectiveMaxDate, selectedDate, today]);

  const handleSelectDate = (dateObj) => {
    onChangeText?.(formatDateToSlash(dateObj));
    setModalVisible(false);
  };

  return (
    <>
      <View
        style={[
          styles.inputWrapper,
          hasError && styles.inputWrapperError,
          containerStyle,
        ]}
      >
        <TextInput
          style={styles.textInput}
          placeholder={placeholder}
          placeholderTextColor={COLORS.placeholder}
          value={value}
          onChangeText={handleManualChange}
          keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'numeric'}
          maxLength={10}
          returnKeyType="next"
        />
        <TouchableOpacity
          style={styles.calendarBtn}
          onPress={handleOpenCalendar}
          activeOpacity={0.75}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel="Buka kalender pilih tanggal"
        >
          <Ionicons name="calendar-outline" size={20} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setModalVisible(false)}
        >
          <Pressable style={styles.modalCard} onPress={() => {}}>
            {/* Header Modal */}
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderLeft}>
                <View style={styles.headerIconBadge}>
                  <Ionicons name="calendar" size={18} color="#FFFFFF" />
                </View>
                <View>
                  <Text style={styles.modalTitle}>{modalTitle}</Text>
                  <Text style={styles.modalSub}>
                    {selectedDate
                      ? `Terpilih: ${formatDateToSlash(selectedDate)}`
                      : 'Pilih tanggal pada kalender'}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setModalVisible(false)}
                accessibilityLabel="Tutup kalender"
              >
                <Ionicons name="close" size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Navigasi Bulan & Toggle Pemilih Cepat Bulan/Tahun */}
            <View style={styles.navBar}>
              <TouchableOpacity
                style={styles.navArrowBtn}
                onPress={handlePrevMonth}
                activeOpacity={0.75}
                accessibilityLabel="Bulan sebelumnya"
              >
                <Ionicons
                  name="chevron-back"
                  size={18}
                  color={COLORS.primary}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.monthYearTrigger}
                onPress={() =>
                  setPickerMode((m) =>
                    m === 'calendar' ? 'monthYear' : 'calendar'
                  )
                }
                activeOpacity={0.8}
              >
                <Text style={styles.monthYearText}>
                  {BULAN_INDO[viewMonth]} {viewYear}
                </Text>
                <Ionicons
                  name={
                    pickerMode === 'monthYear' ? 'chevron-up' : 'chevron-down'
                  }
                  size={16}
                  color={COLORS.primary}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.navArrowBtn,
                  !canGoNextMonth && styles.navArrowBtnDisabled,
                ]}
                onPress={handleNextMonth}
                disabled={!canGoNextMonth}
                activeOpacity={0.75}
                accessibilityLabel="Bulan berikutnya"
              >
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={canGoNextMonth ? COLORS.primary : '#CBD5E1'}
                />
              </TouchableOpacity>
            </View>

            {pickerMode === 'monthYear' ? (
              <View style={styles.quickPickerWrap}>
                <Text style={styles.quickSectionLabel}>Pilih Tahun</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.yearRow}
                >
                  {yearList.map((yr) => {
                    const active = yr === viewYear;
                    return (
                      <TouchableOpacity
                        key={yr}
                        style={[
                          styles.yearChip,
                          active && styles.yearChipActive,
                        ]}
                        onPress={() => {
                          setViewYear(yr);
                          // Jika bulan aktif melebihi maxDate pada tahun tersebut, sesuaikan
                          if (
                            yr === effectiveMaxDate.getFullYear() &&
                            viewMonth > effectiveMaxDate.getMonth()
                          ) {
                            setViewMonth(effectiveMaxDate.getMonth());
                          }
                        }}
                        activeOpacity={0.8}
                      >
                        <Text
                          style={[
                            styles.yearChipText,
                            active && styles.yearChipTextActive,
                          ]}
                        >
                          {yr}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                <Text style={styles.quickSectionLabel}>Pilih Bulan</Text>
                <View style={styles.monthGrid}>
                  {BULAN_SINGKAT.map((label, idx) => {
                    const isFutureMonth =
                      viewYear === effectiveMaxDate.getFullYear() &&
                      idx > effectiveMaxDate.getMonth();
                    const active = idx === viewMonth;
                    return (
                      <TouchableOpacity
                        key={label}
                        style={[
                          styles.monthCell,
                          active && styles.monthCellActive,
                          isFutureMonth && styles.monthCellDisabled,
                        ]}
                        disabled={isFutureMonth}
                        onPress={() => {
                          setViewMonth(idx);
                          setPickerMode('calendar');
                        }}
                        activeOpacity={0.8}
                      >
                        <Text
                          style={[
                            styles.monthCellText,
                            active && styles.monthCellTextActive,
                            isFutureMonth && styles.monthCellTextDisabled,
                          ]}
                        >
                          {label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : (
              <>
                {/* Header Nama Hari (Min - Sab) */}
                <View style={styles.weekHeader}>
                  {HARI_SINGKAT.map((dayName) => (
                    <View key={dayName} style={styles.weekCell}>
                      <Text
                        style={[
                          styles.weekText,
                          dayName === 'Min' && styles.weekTextSunday,
                        ]}
                      >
                        {dayName}
                      </Text>
                    </View>
                  ))}
                </View>

                {/* Grid Tanggal */}
                <View style={styles.daysGrid}>
                  {calendarCells.map((cell) => {
                    if (cell.empty) {
                      return <View key={cell.key} style={styles.dayCellWrap} />;
                    }
                    return (
                      <View key={cell.key} style={styles.dayCellWrap}>
                        <TouchableOpacity
                          style={[
                            styles.dayBtn,
                            cell.isToday && !cell.isSelected && styles.dayBtnToday,
                            cell.isSelected && styles.dayBtnSelected,
                            cell.isDisabled && styles.dayBtnDisabled,
                          ]}
                          disabled={cell.isDisabled}
                          onPress={() => handleSelectDate(cell.date)}
                          activeOpacity={0.8}
                        >
                          <Text
                            style={[
                              styles.dayText,
                              cell.isToday &&
                                !cell.isSelected &&
                                styles.dayTextToday,
                              cell.isSelected && styles.dayTextSelected,
                              cell.isDisabled && styles.dayTextDisabled,
                            ]}
                          >
                            {cell.day}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </View>
              </>
            )}

            {/* Footer Modal */}
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.todayBtn}
                onPress={() => handleSelectDate(effectiveMaxDate)}
                activeOpacity={0.8}
              >
                <Text style={styles.todayBtnText}>Hari Ini</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setModalVisible(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelBtnText}>Tutup</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  inputWrapper: {
    height: 48,
    backgroundColor: COLORS.inputBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    paddingLeft: 14,
    paddingRight: 6,
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputWrapperError: {
    borderColor: COLORS.dangerBorder,
    backgroundColor: COLORS.dangerSoft,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
    paddingVertical: 8,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },
  calendarBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.mintLight,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? { cursor: 'pointer' } : {}),
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 28, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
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
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  headerIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  modalSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? { cursor: 'pointer' } : {}),
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 6,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  navArrowBtn: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? { cursor: 'pointer' } : {}),
  },
  navArrowBtnDisabled: {
    opacity: 0.45,
    ...(Platform.OS === 'web' ? { cursor: 'default' } : {}),
  },
  monthYearTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.mintLight,
    ...(Platform.OS === 'web' ? { cursor: 'pointer' } : {}),
  },
  monthYearText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
  quickPickerWrap: {
    gap: 10,
    paddingVertical: 4,
  },
  quickSectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  yearRow: {
    gap: 8,
    paddingVertical: 2,
  },
  yearChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    ...(Platform.OS === 'web' ? { cursor: 'pointer' } : {}),
  },
  yearChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  yearChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  yearChipTextActive: {
    color: '#FFFFFF',
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  monthCell: {
    width: '22.5%',
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    ...(Platform.OS === 'web' ? { cursor: 'pointer' } : {}),
  },
  monthCellActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  monthCellDisabled: {
    opacity: 0.35,
    ...(Platform.OS === 'web' ? { cursor: 'default' } : {}),
  },
  monthCellText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  monthCellTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  monthCellTextDisabled: {
    color: COLORS.textMuted,
  },
  weekHeader: {
    flexDirection: 'row',
  },
  weekCell: {
    width: '14.2857%',
    alignItems: 'center',
    paddingVertical: 4,
  },
  weekText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  weekTextSunday: {
    color: COLORS.danger,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCellWrap: {
    width: '14.2857%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
  },
  dayBtn: {
    width: 36,
    height: 36,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? { cursor: 'pointer' } : {}),
  },
  dayBtnToday: {
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.mintLight,
  },
  dayBtnSelected: {
    backgroundColor: COLORS.primary,
  },
  dayBtnDisabled: {
    opacity: 0.3,
    ...(Platform.OS === 'web' ? { cursor: 'default' } : {}),
  },
  dayText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  dayTextToday: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  dayTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  dayTextDisabled: {
    color: COLORS.textMuted,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.borderSubtle,
    gap: 10,
  },
  todayBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: COLORS.mintLight,
    ...(Platform.OS === 'web' ? { cursor: 'pointer' } : {}),
  },
  todayBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  cancelBtn: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    ...(Platform.OS === 'web' ? { cursor: 'pointer' } : {}),
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
});
