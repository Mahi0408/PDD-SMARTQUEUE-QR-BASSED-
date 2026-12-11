import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert, Switch } from 'react-native';
import { ArrowLeft, User, Mail, Phone, MapPin, Save, Bell, BellOff } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getOwnerProfile, updateOwnerProfile } from '../../api/services';

const ProfileSettingsScreen = ({ navigation }: any) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [ownerId, setOwnerId] = useState<string | null>(null);

  const [profile, setProfile] = useState({
    ownerName: '',
    email: '',
    phone: '',
    address: '',
    businessName: '',
    emailNotifications: true,
    smsNotifications: false,
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const userStr = await AsyncStorage.getItem('ownerUser');
      if (userStr) {
        const u = JSON.parse(userStr);
        setOwnerId(u.userId);
        const data = await getOwnerProfile(u.userId);
        if (data) {
          setProfile({
            ownerName: data.ownerName || '',
            email: data.email || '',
            phone: data.phone || '',
            address: data.address || '',
            businessName: data.businessName || '',
            emailNotifications: data.emailNotifications ?? true,
            smsNotifications: data.smsNotifications ?? false,
          });
        }
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!ownerId) return;
    setSaving(true);
    try {
      await updateOwnerProfile(ownerId, profile);
      Alert.alert('Success', 'Profile updated successfully!');
    } catch (err) {
      console.error('Error updating profile:', err);
      Alert.alert('Error', 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator color="#7c3aed" size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.goBack()}>
          <ArrowLeft size={20} color="#94a3b8" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile Settings</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        <View style={styles.avatarContainer}>
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarInitials}>
              {profile.ownerName ? profile.ownerName.charAt(0).toUpperCase() : 'O'}
            </Text>
          </View>
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Owner Name</Text>
          <View style={styles.inputContainer}>
            <User size={18} color="#64748b" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              value={profile.ownerName}
              onChangeText={(t) => setProfile(prev => ({ ...prev, ownerName: t }))}
              placeholder="Your Name"
              placeholderTextColor="#64748b"
            />
          </View>
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Business Name</Text>
          <View style={styles.inputContainer}>
            <User size={18} color="#64748b" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              value={profile.businessName}
              onChangeText={(t) => setProfile(prev => ({ ...prev, businessName: t }))}
              placeholder="Your Business"
              placeholderTextColor="#64748b"
            />
          </View>
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Email Address</Text>
          <View style={styles.inputContainer}>
            <Mail size={18} color="#64748b" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              value={profile.email}
              onChangeText={(t) => setProfile(prev => ({ ...prev, email: t }))}
              placeholder="Email Address"
              placeholderTextColor="#64748b"
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Phone Number</Text>
          <View style={styles.inputContainer}>
            <Phone size={18} color="#64748b" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              value={profile.phone}
              onChangeText={(t) => setProfile(prev => ({ ...prev, phone: t }))}
              placeholder="Phone Number"
              placeholderTextColor="#64748b"
              keyboardType="phone-pad"
            />
          </View>
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Address</Text>
          <View style={styles.inputContainer}>
            <MapPin size={18} color="#64748b" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              value={profile.address}
              onChangeText={(t) => setProfile(prev => ({ ...prev, address: t }))}
              placeholder="Full Address"
              placeholderTextColor="#64748b"
            />
          </View>
        </View>

        <View style={styles.divider} />

        <Text style={styles.sectionTitle}>Notification Preferences</Text>
        
        <View style={styles.switchRow}>
          <View style={styles.switchInfo}>
            {profile.emailNotifications ? <Bell size={18} color="#7c3aed" /> : <BellOff size={18} color="#64748b" />}
            <Text style={styles.switchLabel}>Email Notifications</Text>
          </View>
          <Switch
            value={profile.emailNotifications}
            onValueChange={(val) => setProfile(prev => ({ ...prev, emailNotifications: val }))}
            trackColor={{ false: '#1e293b', true: '#7c3aed' }}
            thumbColor={'#ffffff'}
          />
        </View>

        <View style={styles.switchRow}>
          <View style={styles.switchInfo}>
            {profile.smsNotifications ? <Bell size={18} color="#7c3aed" /> : <BellOff size={18} color="#64748b" />}
            <Text style={styles.switchLabel}>SMS Notifications</Text>
          </View>
          <Switch
            value={profile.smsNotifications}
            onValueChange={(val) => setProfile(prev => ({ ...prev, smsNotifications: val }))}
            trackColor={{ false: '#1e293b', true: '#7c3aed' }}
            thumbColor={'#ffffff'}
          />
        </View>

      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
          {saving ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : (
            <>
              <Save size={20} color="#ffffff" />
              <Text style={styles.saveBtnText}>Save Changes</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default ProfileSettingsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090d16',
  },
  centerContainer: {
    flex: 1,
    backgroundColor: '#090d16',
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderColor: '#131929',
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#131929',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 40,
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  avatarPlaceholder: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#7c3aed',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: '#1e293b',
  },
  avatarInitials: {
    color: '#ffffff',
    fontSize: 36,
    fontWeight: 'bold',
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#131929',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: 50,
    color: '#ffffff',
    fontSize: 15,
  },
  divider: {
    height: 1,
    backgroundColor: '#1e293b',
    marginVertical: 24,
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 16,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#131929',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 12,
  },
  switchInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  switchLabel: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '500',
    marginLeft: 12,
  },
  footer: {
    padding: 24,
    borderTopWidth: 1,
    borderColor: '#131929',
    backgroundColor: '#090d16',
  },
  saveBtn: {
    backgroundColor: '#7c3aed',
    height: 52,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    marginLeft: 8,
  }
});
