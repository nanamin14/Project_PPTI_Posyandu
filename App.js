import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PosyanduProvider } from './src/context/PosyanduContext';
import Beranda from './src/screens/Beranda';
import DataBalita from './src/screens/DataBalita';
import FormDaftar from './src/screens/FormDaftar';
import PencatatanKunjungan from './src/screens/PencatatanKunjungan';
import GrafikKMS from './src/screens/GrafikKMS';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <SafeAreaProvider>
      <PosyanduProvider>
        <NavigationContainer>
          <Stack.Navigator
            initialRouteName="Beranda"
            screenOptions={{ headerShown: false }}
          >
            <Stack.Screen name="Beranda" component={Beranda} />
            <Stack.Screen name="DataBalita" component={DataBalita} />
            <Stack.Screen name="FormDaftar" component={FormDaftar} />
            <Stack.Screen
              name="PencatatanKunjungan"
              component={PencatatanKunjungan}
            />
            <Stack.Screen name="GrafikKMS" component={GrafikKMS} />
          </Stack.Navigator>
        </NavigationContainer>
      </PosyanduProvider>
    </SafeAreaProvider>
  );
}
