import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Image, Dimensions } from 'react-native';
import { Ticket, Store } from 'lucide-react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

const RoleSelectionScreen = ({ navigation }: any) => {
  const handleRoleSelect = async (role: 'customer' | 'owner') => {
    try {
      if (role === 'customer') {
        const token = await SecureStore.getItemAsync('customerToken');
        const user = await AsyncStorage.getItem('customerUser');
        if (token && user) {
          navigation.navigate('CustomerApp');
          return;
        }
      } else {
        const token = await SecureStore.getItemAsync('ownerToken');
        const user = await AsyncStorage.getItem('ownerUser');
        if (token && user) {
          navigation.navigate('OwnerApp');
          return;
        }
      }
    } catch (e) {
      console.warn('Could not read session token:', e);
    }
    navigation.navigate('Login', { role });
  };
  return (
    <View style={styles.container}>
      {/* Background blobs for premium glassmorphic feel */}
      <View style={[styles.blob, styles.blobBlue]} />
      <View style={[styles.blob, styles.blobPurple]} />

      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.logoText}>SmartQueue</Text>
          <Text style={styles.subtitle}>Digital queue management made seamless</Text>
        </View>

        <View style={styles.cardsContainer}>
          <Text style={styles.title}>What are you using SmartQueue for?</Text>

          {/* Customer Card */}
          <TouchableOpacity 
            style={[styles.card, styles.customerCard]} 
            activeOpacity={0.8}
            onPress={() => handleRoleSelect('customer')}
          >
            <View style={[styles.iconContainer, styles.customerIconBg]}>
              <Ticket size={32} color="#3b82f6" />
            </View>
            <View style={styles.cardTextContainer}>
              <Text style={styles.cardTitle}>Join a Queue</Text>
              <Text style={styles.cardDesc}>Scan QR codes, track wait times, and get served faster as a Customer.</Text>
            </View>
          </TouchableOpacity>

          {/* Owner Card */}
          <TouchableOpacity 
            style={[styles.card, styles.ownerCard]} 
            activeOpacity={0.8}
            onPress={() => handleRoleSelect('owner')}
          >
            <View style={[styles.iconContainer, styles.ownerIconBg]}>
              <Store size={32} color="#a78bfa" />
            </View>
            <View style={styles.cardTextContainer}>
              <Text style={styles.cardTitle}>Manage a Business</Text>
              <Text style={styles.cardDesc}>Create queues, call next customers, and manage walk-ins as a Shop Owner.</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

export default RoleSelectionScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090d16',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blob: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    opacity: 0.15,
  },
  blobBlue: {
    backgroundColor: '#3b82f6',
    top: -50,
    left: -50,
  },
  blobPurple: {
    backgroundColor: '#7c3aed',
    bottom: -50,
    right: -50,
  },
  content: {
    width: '90%',
    maxWidth: 400,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 40,
    height: '85%',
  },
  header: {
    alignItems: 'center',
    marginTop: 20,
  },
  logoText: {
    fontSize: 40,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -1,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 8,
    textAlign: 'center',
  },
  cardsContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#e2e8f0',
    marginBottom: 24,
    textAlign: 'center',
  },
  card: {
    width: '100%',
    backgroundColor: '#131929',
    borderRadius: 24,
    padding: 24,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#1e293b',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 5,
  },
  customerCard: {
    borderColor: 'rgba(59, 130, 246, 0.15)',
  },
  ownerCard: {
    borderColor: 'rgba(124, 58, 237, 0.15)',
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 20,
  },
  customerIconBg: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
  },
  ownerIconBg: {
    backgroundColor: 'rgba(124, 58, 237, 0.1)',
  },
  cardTextContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
  },
  cardDesc: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 6,
    lineHeight: 18,
  },
});
