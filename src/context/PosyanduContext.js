// Lapisan kompatibilitas: semua layar lama memakai `usePosyandu` dari file ini.
// State sebenarnya dikelola oleh AppContext (dengan penyimpanan permanen).
export * from './posyanduData';
export {
  AppProvider as PosyanduProvider,
  useApp as usePosyandu,
} from './AppContext';
