import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, LogBox } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Compass, Clock, User, Store, History, ClipboardList } from 'lucide-react-native';

// Suppress harmless development warnings in dev mode only
if (__DEV__) {
  LogBox.ignoreLogs([
    'Cannot connect to Expo CLI',
    "The action 'NAVIGATE'",
    'AxiosError: Network Error',
    'Network response timed out',
  ]);
}

// Auth Screens
import RoleSelectionScreen from './src/screens/auth/RoleSelectionScreen';
import LoginScreen from './src/screens/auth/LoginScreen';
import RegisterScreen from './src/screens/auth/RegisterScreen';
import OtpScreen from './src/screens/auth/OtpScreen';
import CustomerRegisterScreen from './src/screens/auth/CustomerRegisterScreen';
import OwnerRegisterScreen from './src/screens/auth/OwnerRegisterScreen';

// Customer Screens
import CustomerDashboard from './src/screens/customer/CustomerDashboard';
import ScanQrScreen from './src/screens/customer/ScanQrScreen';
import CustomerJoinQueueScreen from './src/screens/customer/CustomerJoinQueueScreen';
import LiveTokenScreen from './src/screens/customer/LiveTokenScreen';
import CustomerHistoryScreen from './src/screens/customer/CustomerHistoryScreen';
import CustomerProfileScreen from './src/screens/customer/CustomerProfileScreen';

// Owner Screens
import OwnerDashboard from './src/screens/owner/OwnerDashboard';
import ActiveQueueScreen from './src/screens/owner/ActiveQueueScreen';
import RecoveryQueueScreen from './src/screens/owner/RecoveryQueueScreen';
import BusinessProfileScreen from './src/screens/owner/BusinessProfileScreen';
import QueueHistoryScreen from './src/screens/owner/QueueHistoryScreen';
import QueueManagementScreen from './src/screens/owner/QueueManagementScreen';
import CreateQueueScreen from './src/screens/owner/CreateQueueScreen';
import EditQueueScreen from './src/screens/owner/EditQueueScreen';
import QueueAnalyticsScreen from './src/screens/owner/QueueAnalyticsScreen';
import ProfileSettingsScreen from './src/screens/owner/ProfileSettingsScreen';
import NotificationsScreen from './src/screens/owner/NotificationsScreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// Customer Bottom Tab Navigator
function CustomerTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#090d16',
          borderTopWidth: 1,
          borderTopColor: '#131929',
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarActiveTintColor: '#3b82f6',
        tabBarInactiveTintColor: '#64748b',
      }}
    >
      <Tab.Screen 
        name="Dashboard" 
        component={CustomerDashboard} 
        options={{
          tabBarLabel: 'Explore',
          tabBarIcon: ({ color, size }) => <Compass color={color} size={size} />,
        }}
      />
      <Tab.Screen 
        name="CustomerHistory" 
        component={CustomerHistoryScreen} 
        options={{
          tabBarLabel: 'History',
          tabBarIcon: ({ color, size }) => <History color={color} size={size} />,
        }}
      />
      <Tab.Screen 
        name="CustomerProfile" 
        component={CustomerProfileScreen} 
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, size }) => <User color={color} size={size} />,
        }}
      />
    </Tab.Navigator>
  );
}

// Owner Bottom Tab Navigator
function OwnerTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#090d16',
          borderTopWidth: 1,
          borderTopColor: '#131929',
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarActiveTintColor: '#7c3aed',
        tabBarInactiveTintColor: '#64748b',
      }}
    >
      <Tab.Screen 
        name="Dashboard" 
        component={OwnerDashboard} 
        options={{
          tabBarLabel: 'Monitor',
          tabBarIcon: ({ color, size }) => <Store color={color} size={size} />,
        }}
      />
      <Tab.Screen 
        name="QueueManagement" 
        component={QueueManagementScreen} 
        options={{
          tabBarLabel: 'Configure',
          tabBarIcon: ({ color, size }) => <ClipboardList color={color} size={size} />,
        }}
      />
      <Tab.Screen 
        name="QueueHistory" 
        component={QueueHistoryScreen} 
        options={{
          tabBarLabel: 'Logs',
          tabBarIcon: ({ color, size }) => <History color={color} size={size} />,
        }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <NavigationContainer>
      <StatusBar style="light" />
      <Stack.Navigator 
        initialRouteName="RoleSelection"
        screenOptions={{ headerShown: false }}
      >
        {/* Auth flow stack - Home screen */}
        <Stack.Screen name="RoleSelection" component={RoleSelectionScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        <Stack.Screen name="Otp" component={OtpScreen} />
        <Stack.Screen name="CustomerRegisterDetails" component={CustomerRegisterScreen} />
        <Stack.Screen name="OwnerRegisterDetails" component={OwnerRegisterScreen} />

        {/* Customer flow stack */}
        <Stack.Screen name="CustomerApp" component={CustomerTabNavigator} />
        <Stack.Screen name="CustomerDashboard" component={CustomerTabNavigator} />
        <Stack.Screen name="ScanQr" component={ScanQrScreen} />
        <Stack.Screen name="CustomerJoinQueue" component={CustomerJoinQueueScreen} />
        <Stack.Screen name="LiveToken" component={LiveTokenScreen} />

        {/* Owner flow stack */}
        <Stack.Screen name="OwnerApp" component={OwnerTabNavigator} />
        <Stack.Screen name="OwnerDashboard" component={OwnerTabNavigator} />
        <Stack.Screen name="ActiveQueue" component={ActiveQueueScreen} />
        <Stack.Screen name="RecoveryQueue" component={RecoveryQueueScreen} />
        <Stack.Screen name="BusinessProfile" component={BusinessProfileScreen} />
        <Stack.Screen name="CreateQueue" component={CreateQueueScreen} />
        <Stack.Screen name="EditQueue" component={EditQueueScreen} />
        <Stack.Screen name="QueueAnalytics" component={QueueAnalyticsScreen} />
        <Stack.Screen name="ProfileSettings" component={ProfileSettingsScreen} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: '#090d16',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
