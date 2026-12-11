import React, { useState, useEffect, useCallback } from 'react';
import { 
  StyleSheet, Text, View, TextInput, TouchableOpacity, 
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView,
  Switch, Alert
} from 'react-native';
import { 
  ArrowLeft, User, Smartphone, AlertCircle, CheckCircle2, 
  Mail, AtSign, RefreshCw, LogOut 
} from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { getCustomerProfile, updateCustomerProfile } from '../../api/services';
import { CustomerProfileDTO } from '../../types';

const CustomerProfileScreen = ({ navigation }: any) => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [customerId, setCustomerId] = useState('');
  const [profile, setProfile] = useState<CustomerProfileDTO>({
    name: '',
    username: '',
    email: '',
    phoneNumber: '',
    gender: 'MALE',
    age: 0,
    accessibilityNeeds: 'No'
  });
  const [ageText, setAgeText] = useState('');
  const [isPhysicallyChallenged, setIsPhysicallyChallenged] = useState(false);
  const [accessibilityDetails, setAccessibilityDetails] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);

  const fetchProfile = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    try {
      const userStr = await AsyncStorage.getItem('customerUser');
      if (userStr) {
        const u = JSON.parse(userStr);
        const resolvedId = u.userId || u.email || 'me';
        setCustomerId(resolvedId);

        // Pre-populate immediately with stored auth session email/username so it is never blank
        const defaultEmail = u.email || '';
        const defaultUsername = u.username || (defaultEmail ? defaultEmail.split('@')[0] : '');
        const defaultName = u.name || '';

        setProfile(prev => ({
          ...prev,
          email: prev.email || defaultEmail,
          username: prev.username || defaultUsername,
          name: prev.name || defaultName
        }));

        try {
          const data = await getCustomerProfile(resolvedId);
          if (data) {
            const finalEmail = data.email || defaultEmail;
            const finalUsername = data.username || (finalEmail ? finalEmail.split('@')[0] : defaultUsername);
            const finalName = data.name || finalUsername;
            
            setProfile({
              name: finalName,
              username: finalUsername,
              email: finalEmail,
              phoneNumber: data.phoneNumber || '',
              gender: data.gender || 'MALE',
              age: data.age || 0,
              accessibilityNeeds: data.accessibilityNeeds || 'No'
            });
            setAgeText(data.age && data.age > 0 ? data.age.toString() : '');

            const hasAccessibility = !!(data.accessibilityNeeds && data.accessibilityNeeds !== 'No');
            setIsPhysicallyChallenged(hasAccessibility);
            setAccessibilityDetails(hasAccessibility ? data.accessibilityNeeds : '');

            // Update stored session with latest name and email
            await AsyncStorage.setItem('customerUser', JSON.stringify({
              ...u,
              name: finalName,
              username: finalUsername,
              email: finalEmail
            }));
          }
        } catch (apiErr: any) {
          console.warn('API getCustomerProfile error (fallback to stored session):', apiErr?.message);
          // If API fails, keep stored session info visible
          setProfile(prev => ({
            ...prev,
            email: prev.email || defaultEmail,
            username: prev.username || defaultUsername
          }));
        }
      }
    } catch (err: any) {
      console.warn('Error reading customerUser session:', err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
    const unsubscribe = navigation.addListener('focus', () => {
      fetchProfile();
    });
    return unsubscribe;
  }, [navigation, fetchProfile]);

  const handleSave = async () => {
    if (!profile.name?.trim()) {
      setError('Full Name is required');
      return;
    }

    if (!profile.phoneNumber?.trim()) {
      setError('Phone Number is required');
      return;
    }

    const ageNum = parseInt(ageText);
    if (isNaN(ageNum) || ageNum <= 0 || ageNum > 120) {
      setError('Please enter a valid age (1-120)');
      return;
    }

    setError(null);
    setSuccess(false);
    setSaving(true);

    try {
      const updatedProfile: CustomerProfileDTO = {
        ...profile,
        age: ageNum,
        accessibilityNeeds: isPhysicallyChallenged ? (accessibilityDetails || 'Yes') : 'No'
      };

      await updateCustomerProfile(customerId, updatedProfile);
      
      // Update local storage so dashboard displays updated name immediately
      const userStr = await AsyncStorage.getItem('customerUser');
      if (userStr) {
        const u = JSON.parse(userStr);
        await AsyncStorage.setItem('customerUser', JSON.stringify({
          ...u,
          name: updatedProfile.name,
          username: updatedProfile.username,
          email: updatedProfile.email || u.email
        }));
      }

      setProfile(updatedProfile);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
      Alert.alert('Success', 'Profile updated successfully!');
    } catch (err: any) {
      console.warn('Error updating profile:', err?.response?.data?.message || err?.message);
      setError(err?.response?.data?.message || err?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Logout', 
        style: 'destructive',
        onPress: async () => {
          await SecureStore.deleteItemAsync('customerToken');
          await AsyncStorage.removeItem('customerUser');
          navigation.reset({
            index: 0,
            routes: [{ name: 'RoleSelection' }],
          });
        }
      }
    ]);
  };

  const handleGoBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Dashboard');
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator color="#3b82f6" size="large" />
        <Text style={styles.loadingText}>Loading profile data...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      {/* Header bar */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.headerIconBtn}
          onPress={handleGoBack}
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color="#94a3b8" />
        </TouchableOpacity>
        
        <Text style={styles.headerTitle}>My Profile</Text>

        <View style={styles.headerRightActions}>
          <TouchableOpacity 
            style={[styles.headerIconBtn, { marginRight: 8 }]}
            onPress={() => fetchProfile(true)}
            activeOpacity={0.7}
            disabled={refreshing}
          >
            {refreshing ? (
              <ActivityIndicator color="#3b82f6" size="small" />
            ) : (
              <RefreshCw size={18} color="#94a3b8" />
            )}
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.headerIconBtn, styles.logoutBtn]}
            onPress={handleLogout}
            activeOpacity={0.7}
          >
            <LogOut size={18} color="#f87171" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        
        {!!success && (
          <View style={styles.successBox}>
            <CheckCircle2 size={20} color="#22c55e" style={styles.iconMargin} />
            <Text style={styles.successText}>Profile changes saved successfully.</Text>
          </View>
        )}

        {!!error && (
          <View style={styles.errorBox}>
            <AlertCircle size={20} color="#f87171" style={styles.iconMargin} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <View style={styles.form}>
          {/* Email (Read only, highlighted) */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Logged-in Email (Read-only)</Text>
            <View style={[styles.inputWrapper, styles.readOnlyWrapper]}>
              <Mail size={18} color="#3b82f6" style={styles.fieldIcon} />
              <Text style={styles.readOnlyText} numberOfLines={1}>
                {profile.email || 'Not available'}
              </Text>
            </View>
          </View>

          {/* Username (Read only) */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Username (Read-only)</Text>
            <View style={[styles.inputWrapper, styles.readOnlyWrapper]}>
              <AtSign size={18} color="#64748b" style={styles.fieldIcon} />
              <Text style={styles.readOnlyText} numberOfLines={1}>
                {profile.username || 'Not set'}
              </Text>
            </View>
          </View>

          {/* Full Name */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Full Name *</Text>
            <View style={styles.inputWrapper}>
              <User size={18} color="#475569" style={styles.fieldIcon} />
              <TextInput
                style={styles.input}
                placeholder="Enter your full name"
                placeholderTextColor="#475569"
                value={profile.name}
                onChangeText={(text) => { setProfile({ ...profile, name: text }); setError(null); }}
              />
            </View>
          </View>

          {/* Phone Number */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Phone Number *</Text>
            <View style={styles.inputWrapper}>
              <Smartphone size={18} color="#475569" style={styles.fieldIcon} />
              <TextInput
                style={styles.input}
                placeholder="Enter 10-digit mobile number"
                placeholderTextColor="#475569"
                keyboardType="phone-pad"
                value={profile.phoneNumber}
                onChangeText={(text) => { setProfile({ ...profile, phoneNumber: text }); setError(null); }}
              />
            </View>
          </View>

          {/* Row: Gender & Age */}
          <View style={styles.row}>
            <View style={[styles.inputContainer, { flex: 1, marginRight: 12 }]}>
              <Text style={styles.label}>Gender</Text>
              <View style={styles.genderContainer}>
                {['MALE', 'FEMALE', 'OTHER'].map((g) => (
                  <TouchableOpacity
                    key={g}
                    style={[
                      styles.genderOption,
                      profile.gender === g && styles.genderSelectedOption
                    ]}
                    onPress={() => setProfile({ ...profile, gender: g })}
                  >
                    <Text style={[
                      styles.genderText,
                      profile.gender === g && styles.genderSelectedText
                    ]}>
                      {g.charAt(0) + g.slice(1).toLowerCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={[styles.inputContainer, { width: 90 }]}>
              <Text style={styles.label}>Age *</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 25"
                  placeholderTextColor="#475569"
                  keyboardType="number-pad"
                  maxLength={3}
                  value={ageText}
                  onChangeText={(text) => {
                    setAgeText(text);
                    setError(null);
                  }}
                />
              </View>
            </View>
          </View>

          {/* Physically Challenged Toggle */}
          <View style={styles.toggleContainer}>
            <View style={styles.toggleTextContainer}>
              <Text style={styles.toggleTitle}>Accessibility Needs?</Text>
              <Text style={styles.toggleSubtitle}>Check this if you require accessibility assistance.</Text>
            </View>
            <Switch
              trackColor={{ false: '#1e293b', true: '#3b82f6' }}
              thumbColor={isPhysicallyChallenged ? '#ffffff' : '#94a3b8'}
              value={isPhysicallyChallenged}
              onValueChange={(val) => {
                setIsPhysicallyChallenged(val);
                setAccessibilityDetails(val ? accessibilityDetails : '');
              }}
            />
          </View>

          {/* Accessibility details input */}
          {isPhysicallyChallenged && (
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Specify Accessibility Details *</Text>
              <View style={styles.textareaWrapper}>
                <TextInput
                  style={styles.textarea}
                  placeholder="Please describe any accessibility needs..."
                  placeholderTextColor="#475569"
                  multiline
                  numberOfLines={4}
                  value={accessibilityDetails}
                  onChangeText={setAccessibilityDetails}
                />
              </View>
            </View>
          )}

          {/* Save Button */}
          <TouchableOpacity 
            style={styles.btn}
            activeOpacity={0.8}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <Text style={styles.btnText}>Save Changes</Text>
            )}
          </TouchableOpacity>
        </View>

      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default CustomerProfileScreen;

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
    padding: 24,
  },
  loadingText: {
    color: '#64748b',
    fontSize: 14,
    marginTop: 16,
    fontWeight: '500',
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
  headerIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#131929',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoutBtn: {
    borderColor: 'rgba(239, 68, 68, 0.2)',
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  scrollContainer: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 40,
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.2)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.2)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  iconMargin: {
    marginRight: 12,
  },
  successText: {
    color: '#22c55e',
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  errorText: {
    color: '#f87171',
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  form: {
    width: '100%',
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94a3b8',
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#131929',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 56,
  },
  readOnlyWrapper: {
    backgroundColor: 'rgba(30, 41, 59, 0.35)',
    borderColor: '#1e293b',
  },
  readOnlyText: {
    color: '#e2e8f0',
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
  },
  fieldIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    color: '#ffffff',
    fontSize: 15,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  genderContainer: {
    flexDirection: 'row',
    backgroundColor: '#131929',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 16,
    padding: 4,
    height: 56,
    alignItems: 'center',
  },
  genderOption: {
    flex: 1,
    height: '100%',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  genderSelectedOption: {
    backgroundColor: '#3b82f6',
  },
  genderText: {
    color: '#64748b',
    fontSize: 13,
    fontWeight: '600',
  },
  genderSelectedText: {
    color: '#ffffff',
  },
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#131929',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  toggleTextContainer: {
    flex: 1,
    marginRight: 16,
  },
  toggleTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 4,
  },
  toggleSubtitle: {
    fontSize: 12,
    color: '#64748b',
  },
  textareaWrapper: {
    backgroundColor: '#131929',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
  },
  textarea: {
    color: '#ffffff',
    fontSize: 15,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  btn: {
    backgroundColor: '#3b82f6',
    borderRadius: 16,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  btnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
});
