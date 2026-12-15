import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import BidanNavBar, { BidanHeader } from '../../components/BidanNavBar';
import DataTableFilter from '../../components/DataTableFilter';
import { usePosyandu } from '../../context/PosyanduContext';
import {
  exportPenggunaExcel,
  exportPenggunaPDF,
  previewCetakPenggunaPDF,
} from '../../utils/exportLaporan';

const COLORS = {
  background: '#FFFFFF',
  surfacePage: '#F7F9FA',
  cardBg: '#F8F9FF',
  slateSoft: '#F1F5F9',
  blueSoft: '#E6EEFF',
  primary: '#006768',
  primaryDark: '#1D686A',
  mintLight: '#D5EDE8',
  mintSoft: '#E6F4F1',
  emerald: '#10B981',
  emeraldSoft: '#ECFDF5',
  danger: '#BA1A1A',
  dangerSoft: '#FEF2F2',
  textPrimary: '#121C2A',
  textSecondary: '#3D4949',
  textMuted: '#6D7979',
  borderSubtle: '#E2ECEA',
};

const TABLE_COLUMNS = [
  { key: 'nama', title: 'Nama Lengkap', width: 200 },
  { key: 'username', title: 'Username', width: 150 },
  { key: 'role', title: 'Peran', width: 110 },
  { key: 'posyandu', title: 'Posyandu', width: 190 },
  { key: 'status', title: 'Status', width: 100 },
  { key: 'aksi', title: 'Aksi', width: 120, align: 'right' },
];

export default function KelolaPengguna() {
  const {
    currentUser,
    usersList,
    posyanduList,
    tambahPengguna,
    editPengguna,
    toggleStatusPengguna,
    showToast,
    showConfirm,
  } = usePosyandu();
  const { width } = useWindowDimensions();
  const isTiny = width < 340;
  const isTablet = width >= 768;

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [posyanduFilter, setPosyanduFilter] = useState('ALL');

  // State Modal Tambah / Edit Pengguna
  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [namaLengkap, setNamaLengkap] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [roleInput, setRoleInput] = useState('kader');
  const [posyanduInput, setPosyanduInput] = useState(
    posyanduList[0]?.nama_posyandu || 'Posyandu Banjar Sesandan Kaja'
  );
  const [formError, setFormError] = useState('');
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportingType, setExportingType] = useState(null);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return usersList.filter((u) => {
      const matchSearch =
        !q ||
        u.namaLengkap.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        (u.posyandu && u.posyandu.toLowerCase().includes(q));
      const matchRole = roleFilter === 'ALL' || u.role === roleFilter;
      const matchPos =
        posyanduFilter === 'ALL' || u.posyandu === posyanduFilter;
      return matchSearch && matchRole && matchPos;
    });
  }, [usersList, searchQuery, roleFilter, posyanduFilter]);

  const stats = useMemo(() => {
    const total = usersList.length;
    const kader = usersList.filter((u) => u.role === 'kader').length;
    const bidan = usersList.filter((u) => u.role === 'bidan').length;
    const aktif = usersList.filter((u) => u.status === 'Aktif').length;
    return { total, kader, bidan, aktif };
  }, [usersList]);

  const openAddModal = () => {
    setEditingUser(null);
    setNamaLengkap('');
    setUsername('');
    setPassword('');
    setShowPassword(false);
    setRoleInput('kader');
    setPosyanduInput(
      posyanduList[0]?.nama_posyandu || 'Posyandu Banjar Sesandan Kaja'
    );
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (user) => {
    setEditingUser(user);
    setNamaLengkap(user.namaLengkap);
    setUsername(user.username);
    setPassword('');
    setShowPassword(false);
    setRoleInput(user.role);
    setPosyanduInput(
      user.posyandu ||
        posyanduList[0]?.nama_posyandu ||
        'Posyandu Banjar Sesandan Kaja'
    );
    setFormError('');
    setFormOpen(true);
  };

  const handleSaveUser = () => {
    const cleanName = namaLengkap.trim();
    const cleanUsername = username.trim().toLowerCase();

    if (!cleanName || !cleanUsername) {
      setFormError('Nama lengkap dan username wajib diisi.');
      return;
    }

    if (/\s/.test(cleanUsername)) {
      setFormError('Username harus huruf kecil tanpa spasi.');
      return;
    }

    if (!editingUser && password.trim().length < 6) {
      setFormError('Kata sandi akun baru minimal 6 karakter.');
      return;
    }

    const duplicate = usersList.some(
      (u) =>
        u.username.toLowerCase() === cleanUsername &&
        u.id !== editingUser?.id
    );
    if (duplicate) {
      setFormError('Username tersebut sudah terdaftar.');
      return;
    }

    if (editingUser) {
      editPengguna(editingUser.id, {
        namaLengkap: cleanName,
        username: cleanUsername,
        role: roleInput,
        posyandu:
          roleInput === 'bidan' ? 'Poskesdes Sesandan' : posyanduInput,
        password: password.trim(),
      });
      setFormOpen(false);
      showToast(`Data akun ${cleanName} berhasil diperbarui!`, 'success');
    } else {
      tambahPengguna({
        namaLengkap: cleanName,
        username: cleanUsername,
        role: roleInput,
        posyandu: posyanduInput,
        password: password.trim(),
      });
      setFormOpen(false);
      showToast(`Akun baru ${cleanName} berhasil ditambahkan!`, 'success');
    }
  };

  const handleToggleStatus = (user) => {
    const isDeactivating = user.status === 'Aktif';
    const nextAction = isDeactivating ? 'Nonaktifkan' : 'Aktifkan kembali';
    showConfirm({
      title: `${nextAction} Akun`,
      message: `Yakin ingin ${nextAction.toLowerCase()} akun ${user.namaLengkap}?`,
      confirmText: nextAction,
      cancelText: 'Batal',
      destructive: isDeactivating,
      icon: isDeactivating ? 'person-remove-outline' : 'person-add-outline',
      onConfirm: () => {
        toggleStatusPengguna(user.id);
        showToast(
          `Status akun ${user.namaLengkap} kini ${
            isDeactivating ? 'Nonaktif' : 'Aktif'
          }.`,
          'success'
        );
      },
    });
  };

  const handleExportUsers = () => {
    if (filteredUsers.length === 0) {
      showToast(
        'Tidak ada data pengguna yang sesuai filter untuk diekspor.',
        'warning'
      );
      return;
    }
    setExportModalOpen(true);
  };

  const handleRunUserExport = async (type) => {
    if (exportingType) return;
    if (filteredUsers.length === 0) {
      showToast('Tidak ada data pengguna untuk diekspor.', 'warning');
      return;
    }

    const wasOpen = exportModalOpen;
    setExportModalOpen(false);
    setExportingType(type);
    try {
      if (wasOpen && Platform.OS !== 'web') {
        await new Promise((resolve) => setTimeout(resolve, 280));
      }

      const filterInfo = {
        role: roleFilter,
        posyandu: posyanduFilter,
        namaBidan: currentUser?.namaLengkap || 'Bd. Ni Wayan Sariani, S.Tr.Keb',
        nipBidan: currentUser?.nip || '19850312 201001 2 014',
      };

      if (type === 'excel') {
        await exportPenggunaExcel(filteredUsers, filterInfo);
        if (Platform.OS === 'web') {
          showToast('File Excel Data Pengguna berhasil diunduh!', 'success');
        }
      } else if (type === 'pdf') {
        await exportPenggunaPDF(filteredUsers, filterInfo);
      } else if (type === 'print_pdf') {
        await previewCetakPenggunaPDF(filteredUsers, filterInfo);
      }
    } catch (error) {
      showToast(
        error?.message || 'Gagal mengekspor data pengguna. Silakan coba lagi.',
        'error'
      );
    } finally {
      setExportingType(null);
    }
  };

  const filterConfigs = [
    {
      key: 'role',
      label: 'Semua Peran',
      value: roleFilter,
      onChange: setRoleFilter,
      options: [
        { label: 'Semua Peran', value: 'ALL' },
        { label: 'Kader Posyandu', value: 'kader' },
        { label: 'Bidan Desa', value: 'bidan' },
      ],
    },
    {
      key: 'posyandu',
      label: 'Semua Posyandu',
      value: posyanduFilter,
      onChange: setPosyanduFilter,
      options: [
        { label: 'Semua Posyandu', value: 'ALL' },
        { label: 'Poskesdes Sesandan', value: 'Poskesdes Sesandan' },
        ...posyanduList.map((p) => ({
          label: p.nama_posyandu,
          value: p.nama_posyandu,
        })),
      ],
    },
  ];

  const statItems = [
    {
      label: 'TOTAL PENGGUNA',
      value: stats.total,
      unit: 'Akun terdaftar',
      icon: 'account-group-outline',
      iconBg: COLORS.blueSoft,
      iconColor: COLORS.primary,
      valueColor: COLORS.textPrimary,
    },
    {
      label: 'KADER POSYANDU',
      value: stats.kader,
      unit: 'Kader banjar',
      icon: 'account-heart-outline',
      iconBg: COLORS.blueSoft,
      iconColor: COLORS.primary,
      valueColor: COLORS.textPrimary,
    },
    {
      label: 'BIDAN & NAKES',
      value: stats.bidan,
      unit: 'Tenaga medis',
      icon: 'stethoscope',
      iconBg: COLORS.blueSoft,
      iconColor: COLORS.primary,
      valueColor: COLORS.textPrimary,
    },
    {
      label: 'STATUS AKTIF',
      value: stats.aktif,
      unit: 'Akun aktif saat ini',
      icon: 'shield-check-outline',
      iconBg: COLORS.emeraldSoft,
      iconColor: COLORS.emerald,
      valueColor: COLORS.emerald,
    },
  ];

  const renderUserMobileCard = (user) => {
    const isActive = user.status === 'Aktif';
    const isBidan = user.role === 'bidan';
    return (
      <View style={styles.userCard}>
        <View style={styles.userCardTop}>
          <View
            style={[
              styles.userAvatar,
              isBidan ? styles.userAvatarBidan : styles.userAvatarKader,
            ]}
          >
            <MaterialCommunityIcons
              name={isBidan ? 'stethoscope' : 'account-outline'}
              size={20}
              color={COLORS.primary}
            />
          </View>
          <View style={styles.flexOne}>
            <Text style={styles.userName} numberOfLines={1}>
              {user.namaLengkap}
            </Text>
            <Text style={styles.userUsername}>@{user.username}</Text>
          </View>
          <View
            style={[
              styles.statusPill,
              isActive ? styles.statusPillActive : styles.statusPillInactive,
            ]}
          >
            <Text
              style={[
                styles.statusPillText,
                isActive
                  ? styles.statusPillTextActive
                  : styles.statusPillTextInactive,
              ]}
            >
              {user.status}
            </Text>
          </View>
        </View>

        <View style={styles.userMetaRow}>
          <View style={styles.roleTag}>
            <Text style={styles.roleTagText}>
              {isBidan ? 'Bidan Desa' : 'Kader Posyandu'}
            </Text>
          </View>
          <Text style={styles.userPosyandu} numberOfLines={1}>
            {user.posyandu}
          </Text>
        </View>

        <View style={styles.userActionsRow}>
          <TouchableOpacity
            style={styles.editActionBtn}
            onPress={() => openEditModal(user)}
            activeOpacity={0.8}
          >
            <Ionicons name="create-outline" size={16} color={COLORS.primary} />
            <Text style={styles.editActionText}>Edit</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.toggleActionBtn,
              isActive
                ? styles.toggleBtnDeactivate
                : styles.toggleBtnActivate,
            ]}
            onPress={() => handleToggleStatus(user)}
            activeOpacity={0.8}
          >
            <Ionicons
              name={isActive ? 'ban-outline' : 'checkmark-circle-outline'}
              size={16}
              color={isActive ? COLORS.danger : COLORS.emerald}
            />
            <Text
              style={[
                styles.toggleActionText,
                { color: isActive ? COLORS.danger : COLORS.emerald },
              ]}
            >
              {isActive ? 'Nonaktifkan' : 'Aktifkan'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderUserTableRow = (user) => {
    const isActive = user.status === 'Aktif';
    return (
      <View style={styles.tableRow}>
        <View style={[styles.tableCell, { width: 200 }]}>
          <Text style={styles.tablePrimaryText} numberOfLines={1}>
            {user.namaLengkap}
          </Text>
        </View>
        <View style={[styles.tableCell, { width: 150 }]}>
          <Text style={styles.tableSubText} numberOfLines={1}>
            @{user.username}
          </Text>
        </View>
        <View style={[styles.tableCell, { width: 110 }]}>
          <View style={styles.roleTag}>
            <Text style={styles.roleTagText}>
              {user.role === 'bidan' ? 'Bidan' : 'Kader'}
            </Text>
          </View>
        </View>
        <View style={[styles.tableCell, { width: 190 }]}>
          <Text style={styles.tableSubText} numberOfLines={1}>
            {user.posyandu}
          </Text>
        </View>
        <View style={[styles.tableCell, { width: 100 }]}>
          <View
            style={[
              styles.statusPill,
              isActive ? styles.statusPillActive : styles.statusPillInactive,
            ]}
          >
            <Text
              style={[
                styles.statusPillText,
                isActive
                  ? styles.statusPillTextActive
                  : styles.statusPillTextInactive,
              ]}
            >
              {user.status}
            </Text>
          </View>
        </View>
        <View style={[styles.tableCell, styles.tableActionsCell, { width: 120 }]}>
          <TouchableOpacity
            style={styles.iconSquareBtn}
            onPress={() => openEditModal(user)}
          >
            <Ionicons name="create-outline" size={16} color={COLORS.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.iconSquareBtn,
              {
                backgroundColor: isActive
                  ? COLORS.dangerSoft
                  : COLORS.emeraldSoft,
              },
            ]}
            onPress={() => handleToggleStatus(user)}
          >
            <Ionicons
              name={isActive ? 'ban-outline' : 'checkmark-outline'}
              size={16}
              color={isActive ? COLORS.danger : COLORS.emerald}
            />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" backgroundColor={COLORS.surfacePage} />

      <BidanHeader breadcrumb="Kelola Pengguna" activeTab="Pengguna" />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          isTablet && styles.scrollContentTablet,
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.pageInner,
            isTablet && { maxWidth: 1040 },
          ]}
        >
          {/* Top Header Area & Global Actions */}
          <View style={styles.topHeaderBlock}>
            <Text style={styles.pageTitle}>Manajemen Pengguna Sistem</Text>
            <Text style={styles.pageSubtitle}>
              Kelola akun akses kader Posyandu dan tenaga kesehatan Poskesdes
              Sesandan
            </Text>

            <View style={styles.topActionsRow}>
              <TouchableOpacity
                style={styles.exportBtn}
                onPress={handleExportUsers}
                disabled={Boolean(exportingType)}
                activeOpacity={0.8}
              >
                {exportingType ? (
                  <ActivityIndicator size="small" color={COLORS.primary} />
                ) : (
                  <Ionicons
                    name="share-outline"
                    size={17}
                    color={COLORS.primary}
                  />
                )}
                <Text style={styles.exportBtnText}>
                  {exportingType ? 'Menyiapkan...' : 'Ekspor Data'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.addBtn}
                onPress={openAddModal}
                activeOpacity={0.85}
              >
                <Ionicons name="person-add-outline" size={17} color="#FFFFFF" />
                <Text style={styles.addBtnText}>+ Tambah Pengguna Baru</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* 4 Quick Stats Cards */}
          <View style={styles.statsGrid}>
            {statItems.map((item) => (
              <View
                key={item.label}
                style={[
                  styles.statCard,
                  isTiny
                    ? styles.statFull
                    : isTablet
                    ? styles.statQuarter
                    : styles.statHalf,
                ]}
              >
                <View style={styles.statTop}>
                  <Text style={styles.statLabel} numberOfLines={2}>
                    {item.label}
                  </Text>
                  <View
                    style={[
                      styles.statIconBox,
                      { backgroundColor: item.iconBg },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={item.icon}
                      size={18}
                      color={item.iconColor}
                    />
                  </View>
                </View>
                <View style={styles.statBottom}>
                  <Text style={[styles.statValue, { color: item.valueColor }]}>
                    {item.value}
                  </Text>
                  <Text style={styles.statUnit}>{item.unit}</Text>
                </View>
              </View>
            ))}
          </View>

          {/* Data Table & Filter Reusable Component */}
          <DataTableFilter
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Cari nama atau username pengguna..."
            filters={filterConfigs}
            onResetFilters={() => {
              setSearchQuery('');
              setRoleFilter('ALL');
              setPosyanduFilter('ALL');
            }}
            columns={TABLE_COLUMNS}
            data={filteredUsers}
            keyExtractor={(item) => item.id}
            renderMobileCard={renderUserMobileCard}
            renderTableRow={renderUserTableRow}
            emptyTitle="Belum Ada Pengguna"
            emptyDescription="Belum ada akun kader atau bidan yang sesuai dengan pencarian atau filter."
            emptyIcon="account-cog-outline"
            emptyActionLabel="+ Tambah Pengguna"
            onEmptyAction={openAddModal}
            footerEntityLabel="pengguna terdaftar"
          />
        </View>
      </ScrollView>

      <BidanNavBar activeTab="Pengguna" />

      {/* Modal Tambah / Edit Pengguna Baru (Figma 4:245) */}
      <Modal
        visible={formOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setFormOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <Pressable
            style={styles.modalBackdropInner}
            onPress={() => setFormOpen(false)}
          >
            <Pressable
              style={[styles.modalCard, isTablet && { maxWidth: 560 }]}
              onPress={() => {}}
            >
              <View style={styles.modalHeader}>
                <View style={styles.flexOne}>
                  <View style={styles.modalTagRow}>
                    <View style={styles.modalTagPill}>
                      <Text style={styles.modalTagText}>FORMULIR AKUN</Text>
                    </View>
                    <Text style={styles.modalTagOrg}>Poskesdes Sesandan</Text>
                  </View>
                  <Text style={styles.modalTitle}>
                    {editingUser ? 'Edit Akun Pengguna' : 'Tambah Pengguna Baru'}
                  </Text>
                  <Text style={styles.modalSubtitle}>
                    Buat atau perbarui kredensial akun untuk kader posyandu atau
                    rekan bidan desa.
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.modalCloseBtn}
                  onPress={() => setFormOpen(false)}
                >
                  <Ionicons name="close" size={20} color={COLORS.textPrimary} />
                </TouchableOpacity>
              </View>

              <ScrollView
                style={styles.modalBody}
                contentContainerStyle={styles.modalBodyContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {formError ? (
                  <View style={styles.formErrorBox}>
                    <Text style={styles.formErrorText}>{formError}</Text>
                  </View>
                ) : null}

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>
                    Nama Lengkap <Text style={styles.req}>*</Text>
                  </Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Masukkan nama lengkap beserta gelar..."
                    placeholderTextColor={COLORS.textMuted}
                    value={namaLengkap}
                    onChangeText={(t) => {
                      setNamaLengkap(t);
                      setFormError('');
                    }}
                  />
                  <Text style={styles.fieldHint}>
                    Gunakan nama resmi yang tercantum di SK kader atau dinas.
                  </Text>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>
                    Username <Text style={styles.req}>*</Text>
                  </Text>
                  <View style={styles.inputWithIcon}>
                    <Ionicons
                      name="person-outline"
                      size={16}
                      color={COLORS.textMuted}
                    />
                    <TextInput
                      style={styles.inputInner}
                      placeholder="Contoh: kader_sesandankaja"
                      placeholderTextColor={COLORS.textMuted}
                      value={username}
                      onChangeText={(t) => {
                        setUsername(t);
                        setFormError('');
                      }}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                  </View>
                  <Text style={styles.fieldHint}>Huruf kecil tanpa spasi.</Text>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>
                    Kata Sandi{' '}
                    {!editingUser && <Text style={styles.req}>*</Text>}
                  </Text>
                  <View style={styles.inputWithIcon}>
                    <Ionicons
                      name="lock-closed-outline"
                      size={16}
                      color={COLORS.textMuted}
                    />
                    <TextInput
                      style={styles.inputInner}
                      placeholder={
                        editingUser
                          ? 'Kosongkan jika tidak mengubah sandi'
                          : 'Minimal 6 karakter...'
                      }
                      placeholderTextColor={COLORS.textMuted}
                      value={password}
                      onChangeText={(t) => {
                        setPassword(t);
                        setFormError('');
                      }}
                      secureTextEntry={!showPassword}
                    />
                    <TouchableOpacity
                      onPress={() => setShowPassword((prev) => !prev)}
                    >
                      <Ionicons
                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={18}
                        color={COLORS.textMuted}
                      />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.fieldHint}>
                    Kombinasi huruf dan angka.
                  </Text>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>
                    Peran Pengguna <Text style={styles.req}>*</Text>
                  </Text>
                  <View style={styles.rolePickRow}>
                    <TouchableOpacity
                      style={[
                        styles.rolePickBtn,
                        roleInput === 'kader' && styles.rolePickBtnActive,
                      ]}
                      onPress={() => setRoleInput('kader')}
                    >
                      <Text
                        style={[
                          styles.rolePickText,
                          roleInput === 'kader' && styles.rolePickTextActive,
                        ]}
                      >
                        Kader Posyandu
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.rolePickBtn,
                        roleInput === 'bidan' && styles.rolePickBtnActive,
                      ]}
                      onPress={() => setRoleInput('bidan')}
                    >
                      <Text
                        style={[
                          styles.rolePickText,
                          roleInput === 'bidan' && styles.rolePickTextActive,
                        ]}
                      >
                        Bidan Desa
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {roleInput === 'kader' && (
                  <View style={styles.fieldGroup}>
                    <View style={styles.labelRow}>
                      <Text style={styles.fieldLabel}>
                        Unit Posyandu Banjar
                      </Text>
                      <Text style={styles.khususLabel}>Khusus Kader</Text>
                    </View>
                    <View style={styles.posyanduPickList}>
                      {posyanduList.map((pos) => {
                        const active = posyanduInput === pos.nama_posyandu;
                        return (
                          <TouchableOpacity
                            key={pos.id_posyandu}
                            style={[
                              styles.posyanduPickChip,
                              active && styles.posyanduPickChipActive,
                            ]}
                            onPress={() => setPosyanduInput(pos.nama_posyandu)}
                          >
                            <Text
                              style={[
                                styles.posyanduPickText,
                                active && styles.posyanduPickTextActive,
                              ]}
                            >
                              {pos.banjar}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                )}
              </ScrollView>

              <View style={styles.modalFooter}>
                <TouchableOpacity
                  style={styles.modalCancelBtn}
                  onPress={() => setFormOpen(false)}
                >
                  <Text style={styles.modalCancelText}>Batal</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalSaveBtn}
                  onPress={handleSaveUser}
                >
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={18}
                    color="#FFFFFF"
                  />
                  <Text style={styles.modalSaveText}>Simpan Pengguna</Text>
                </TouchableOpacity>
              </View>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal Pilihan Ekspor Data Pengguna (Excel & PDF Resmi) */}
      <Modal
        visible={exportModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setExportModalOpen(false)}
      >
        <Pressable
          style={styles.exportBackdrop}
          onPress={() => setExportModalOpen(false)}
        >
          <Pressable style={styles.exportModalCard} onPress={() => {}}>
            <View style={styles.exportModalHeader}>
              <View style={styles.flexOne}>
                <Text style={styles.exportModalTitle}>Ekspor Data Pengguna</Text>
                <Text style={styles.exportModalSub}>
                  {filteredUsers.length} pengguna sesuai filter terpilih
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setExportModalOpen(false)}
                style={styles.exportCloseBtn}
              >
                <Ionicons name="close" size={20} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.exportOptionCard}
              onPress={() => handleRunUserExport('excel')}
              activeOpacity={0.85}
            >
              <View
                style={[
                  styles.exportIconCircle,
                  { backgroundColor: COLORS.emeraldSoft },
                ]}
              >
                <MaterialCommunityIcons
                  name="file-excel-outline"
                  size={24}
                  color={COLORS.emerald}
                />
              </View>
              <View style={styles.flexOne}>
                <Text style={styles.exportOptionTitle}>
                  Excel Lengkap (.xlsx)
                </Text>
                <Text style={styles.exportOptionDesc}>
                  Tabel pengguna berformat rapi (header hijau toska, status
                  warna Aktif/Nonaktif, &amp; sheet Ringkasan).
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={COLORS.textMuted}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.exportOptionCard}
              onPress={() => handleRunUserExport('pdf')}
              activeOpacity={0.85}
            >
              <View
                style={[
                  styles.exportIconCircle,
                  { backgroundColor: COLORS.dangerSoft },
                ]}
              >
                <MaterialCommunityIcons
                  name="file-pdf-box"
                  size={24}
                  color="#DC2626"
                />
              </View>
              <View style={styles.flexOne}>
                <Text style={styles.exportOptionTitle}>
                  Laporan Resmi PDF (.pdf)
                </Text>
                <Text style={styles.exportOptionDesc}>
                  {Platform.OS === 'web'
                    ? 'Buka pratinjau cetak A4 Landscape resmi dengan kop Poskesdes Sesandan & pilih Save as PDF.'
                    : 'Format A4 Landscape resmi dengan kop Poskesdes Sesandan & tanda tangan Bidan Desa.'}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={COLORS.textMuted}
              />
            </TouchableOpacity>

            {Platform.OS !== 'web' && (
              <TouchableOpacity
                style={styles.exportOptionCard}
                onPress={() => handleRunUserExport('print_pdf')}
                activeOpacity={0.85}
              >
                <View
                  style={[
                    styles.exportIconCircle,
                    { backgroundColor: COLORS.blueSoft },
                  ]}
                >
                  <Ionicons
                    name="print-outline"
                    size={22}
                    color={COLORS.primary}
                  />
                </View>
                <View style={styles.flexOne}>
                  <Text style={styles.exportOptionTitle}>
                    Cetak / Simpan PDF ke HP
                  </Text>
                  <Text style={styles.exportOptionDesc}>
                    Buka pratinjau tabel PDF langsung di dialog cetak HP dan
                    pilih Save as PDF.
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.exportCancelBtn}
              onPress={() => setExportModalOpen(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.exportCancelText}>Batal</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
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
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.surfacePage,
  },
  flexOne: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 128,
  },
  scrollContentTablet: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  pageInner: {
    width: '100%',
    gap: 16,
  },
  topHeaderBlock: {
    gap: 6,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  pageSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  topActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 6,
  },
  exportBtn: {
    height: 44,
    backgroundColor: COLORS.blueSoft,
    borderRadius: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  exportBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  addBtn: {
    height: 44,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    ...CARD_SHADOW,
  },
  addBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 12,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: '#E9EEF5',
    ...CARD_SHADOW,
  },
  statFull: { width: '100%' },
  statHalf: { width: '48%', flexGrow: 1 },
  statQuarter: { width: '23%', flexGrow: 1 },
  statTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 6,
  },
  statLabel: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    letterSpacing: 0.4,
  },
  statIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statBottom: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    flexWrap: 'wrap',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  statUnit: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  userCard: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  userCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatarBidan: {
    backgroundColor: COLORS.mintLight,
  },
  userAvatarKader: {
    backgroundColor: COLORS.blueSoft,
  },
  userName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  userUsername: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 9999,
  },
  statusPillActive: {
    backgroundColor: COLORS.emeraldSoft,
  },
  statusPillInactive: {
    backgroundColor: COLORS.dangerSoft,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusPillTextActive: {
    color: COLORS.emerald,
  },
  statusPillTextInactive: {
    color: COLORS.danger,
  },
  userMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  roleTag: {
    backgroundColor: COLORS.mintSoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 9999,
  },
  roleTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  userPosyandu: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  userActionsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 2,
  },
  editActionBtn: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.mintSoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  editActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  toggleActionBtn: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  toggleBtnDeactivate: {
    backgroundColor: COLORS.dangerSoft,
  },
  toggleBtnActivate: {
    backgroundColor: COLORS.emeraldSoft,
  },
  toggleActionText: {
    fontSize: 13,
    fontWeight: '700',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.borderSubtle,
    minHeight: 54,
  },
  tableCell: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  tablePrimaryText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  tableSubText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  tableActionsCell: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  iconSquareBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: COLORS.mintSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
  },
  modalBackdropInner: {
    flex: 1,
    backgroundColor: 'rgba(39, 49, 63, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxHeight: '90%',
    backgroundColor: COLORS.cardBg,
    borderRadius: 16,
    overflow: 'hidden',
  },
  modalHeader: {
    backgroundColor: COLORS.blueSoft,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  modalTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  modalTagPill: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 9999,
  },
  modalTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalTagOrg: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  modalSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.cardBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    maxHeight: 420,
  },
  modalBodyContent: {
    padding: 18,
    gap: 14,
  },
  formErrorBox: {
    backgroundColor: COLORS.dangerSoft,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  formErrorText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.danger,
  },
  fieldGroup: {
    gap: 5,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  khususLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  req: {
    color: COLORS.danger,
  },
  input: {
    height: 46,
    backgroundColor: COLORS.surfacePage,
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 14,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  inputWithIcon: {
    height: 46,
    backgroundColor: COLORS.surfacePage,
    borderRadius: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  inputInner: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
    paddingVertical: 0,
  },
  fieldHint: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  rolePickRow: {
    flexDirection: 'row',
    gap: 8,
  },
  rolePickBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.surfacePage,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rolePickBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  rolePickText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  rolePickTextActive: {
    color: '#FFFFFF',
  },
  posyanduPickList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  posyanduPickChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.surfacePage,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  posyanduPickChipActive: {
    backgroundColor: COLORS.mintSoft,
    borderColor: COLORS.primary,
  },
  posyanduPickText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  posyanduPickTextActive: {
    color: COLORS.primary,
  },
  modalFooter: {
    backgroundColor: COLORS.slateSoft,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalCancelBtn: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: COLORS.surfacePage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  modalSaveBtn: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modalSaveText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  exportBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 28, 42, 0.48)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  exportModalCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    gap: 12,
  },
  exportModalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  exportModalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  exportModalSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  exportCloseBtn: {
    width: 30,
    height: 30,
    borderRadius: 9999,
    backgroundColor: COLORS.surfacePage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 14,
    backgroundColor: COLORS.surfacePage,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  exportIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportOptionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  exportOptionDesc: {
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  exportCancelBtn: {
    height: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.slateSoft,
    marginTop: 2,
  },
  exportCancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
});
