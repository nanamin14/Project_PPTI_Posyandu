import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useApp } from '../context/AppContext';
import LoginScreen from '../screens/LoginScreen';
import ProfilScreen from '../screens/ProfilScreen';
import PanduanScreen from '../screens/PanduanScreen';
import Beranda from '../screens/Beranda';
import DataBalita from '../screens/DataBalita';
import FormDaftar from '../screens/FormDaftar';
import PencatatanKunjungan from '../screens/PencatatanKunjungan';
import GrafikKMS from '../screens/GrafikKMS';
import DashboardBidan from '../screens/bidan/DashboardBidan';
import KelolaPengguna from '../screens/bidan/KelolaPengguna';
import RekapLaporan from '../screens/bidan/RekapLaporan';

const AuthStack = createNativeStackNavigator();
const KaderStack = createNativeStackNavigator();
const BidanStack = createNativeStackNavigator();

const screenOptions = { headerShown: false };

function KaderNavigator() {
  return (
    <KaderStack.Navigator initialRouteName="Beranda" screenOptions={screenOptions}>
      <KaderStack.Screen name="Beranda" component={Beranda} />
      <KaderStack.Screen name="DataBalita" component={DataBalita} />
      <KaderStack.Screen name="FormDaftar" component={FormDaftar} />
      <KaderStack.Screen
        name="PencatatanKunjungan"
        component={PencatatanKunjungan}
      />
      <KaderStack.Screen name="GrafikKMS" component={GrafikKMS} />
      <KaderStack.Screen name="ProfilScreen" component={ProfilScreen} />
      <KaderStack.Screen name="PanduanScreen" component={PanduanScreen} />
    </KaderStack.Navigator>
  );
}

function BidanNavigator() {
  return (
    <BidanStack.Navigator
      initialRouteName="DashboardBidan"
      screenOptions={screenOptions}
    >
      <BidanStack.Screen name="DashboardBidan" component={DashboardBidan} />
      <BidanStack.Screen name="DataBalita" component={DataBalita} />
      <BidanStack.Screen name="RekapLaporan" component={RekapLaporan} />
      <BidanStack.Screen name="KelolaPengguna" component={KelolaPengguna} />
      <BidanStack.Screen name="FormDaftar" component={FormDaftar} />
      <BidanStack.Screen name="ProfilScreen" component={ProfilScreen} />
      <BidanStack.Screen name="PanduanScreen" component={PanduanScreen} />
    </BidanStack.Navigator>
  );
}

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={screenOptions}>
      <AuthStack.Screen name="LoginScreen" component={LoginScreen} />
      <AuthStack.Screen name="PanduanScreen" component={PanduanScreen} />
    </AuthStack.Navigator>
  );
}

export default function AppNavigator() {
  const { isReady, currentUser } = useApp();

  if (!isReady) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color="#006768" />
        <Text style={styles.splashText}>Memuat data Posyandu...</Text>
      </View>
    );
  }

  if (!currentUser) return <AuthNavigator />;
  if (currentUser.role === 'bidan') return <BidanNavigator />;
  return <KaderNavigator />;
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#F7F9FA',
  },
  splashText: {
    fontSize: 14,
    color: '#3D4949',
  },
});
