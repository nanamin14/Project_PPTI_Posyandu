import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Beranda from './src/screens/Beranda';
import DataBalita from './src/screens/DataBalita';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="DataBalita"
          screenOptions={{ headerShown: false }}
        >
          <Stack.Screen name="DataBalita" component={DataBalita} />
          <Stack.Screen name="Beranda" component={Beranda} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
