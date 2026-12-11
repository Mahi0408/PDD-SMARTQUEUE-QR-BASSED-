import React, { useState } from 'react';
import { 
  StyleSheet, Text, View, TextInput, TouchableOpacity, 
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView,
  Switch, Alert
} from 'react-native';
import { ArrowLeft, User, Smartphone, Lock, AlertCircle, HeartHandshake, Eye, EyeOff } from 'lucide-react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { registerCustomer, loginCustomer } from '../../api/services';

const CustomerRegisterScreen = ({ route, navigation }: any) => {
  const { email } = route.params || { email: '' };

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    password: '',
    confirmPassword: '',
    phoneNumber: '',
    gender: 'MALE',
    age: '',
    isPhysicallyChallenged: false,
    accessibilityDetails: '',
    agreedToTerms: false
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRegister = async () => {
    // Validations
    if (!formData.name || !formData.username || !formData.password || !formData.confirmPassword || !formData.phoneNumber || !formData.age) {
      setError('Please fill in all required fields');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (!formData.agreedToTerms) {
      setError('You must agree to the Terms and Conditions');
      return;
    }

    const ageNum = parseInt(formData.age);
    if (isNaN(ageNum) || ageNum <= 0) {
      setError('Please enter a valid age');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const registerPayload = {
        name: formData.name,
        username: formData.username,
        email: email,
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        gender: formData.gender,
        age: ageNum,
        phoneNumber: formData.phoneNumber,
        accessibilityNeeds: formData.isPhysicallyChallenged ? (formData.accessibilityDetails || 'Yes') : 'No',
        agreedToTerms: formData.agreedToTerms
      };

      await registerCustomer(registerPayload);
      
      // Auto login
      try {
        const loginData = await loginCustomer({ email, password: formData.password });
        await SecureStore.setItemAsync('customerToken', loginData.accessToken);
        await AsyncStorage.setItem('customerUser', JSON.stringify({
          userId: loginData.userId,
          email: loginData.email,
          role: loginData.role
        }));

        navigation.reset({
          index: 0,
          routes: [{ name: 'CustomerApp' }],
        });
      } catch (loginErr) {
        console.error('Auto login failed:', loginErr);
        Alert.alert('Registration Successful', 'Account created! Please log in.');
        navigation.navigate('Login', { role: 'customer' });
      }
    } catch (err: any) {
      console.error(err);
      const msg = err.response?.data?.message || err.message || 'Registration failed. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        
        {/* Back Button */}
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color="#94a3b8" />
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={styles.title}>Customer Profile</Text>
          <Text style={styles.subtitle}>Complete your details to set up your account.</Text>
        </View>

        {!!error && (
          <View style={styles.errorBox}>
            <AlertCircle size={20} color="#f87171" style={styles.errorIcon} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <View style={styles.form}>
          {/* Full Name */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Full Name *</Text>
            <View style={styles.inputWrapper}>
              <User size={18} color="#475569" style={styles.fieldIcon} />
              <TextInput
                style={styles.input}
                placeholder="e.g. John Doe"
                placeholderTextColor="#475569"
                value={formData.name}
                onChangeText={(text) => setFormData({ ...formData, name: text })}
              />
            </View>
          </View>

          {/* Username */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Username *</Text>
            <View style={styles.inputWrapper}>
              <User size={18} color="#475569" style={styles.fieldIcon} />
              <TextInput
                style={styles.input}
                placeholder="e.g. johndoe"
                placeholderTextColor="#475569"
                autoCapitalize="none"
                value={formData.username}
                onChangeText={(text) => setFormData({ ...formData, username: text })}
              />
            </View>
          </View>

          {/* Password */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Password *</Text>
            <View style={styles.inputWrapper}>
              <Lock size={18} color="#475569" style={styles.fieldIcon} />
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor="#475569"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                value={formData.password}
                onChangeText={(text) => setFormData({ ...formData, password: text })}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={styles.eyeToggle}
              >
                {showPassword ? (
                  <EyeOff size={18} color="#64748b" />
                ) : (
                  <Eye size={18} color="#64748b" />
                )}
              </TouchableOpacity>
            </View>
          </View>

          {/* Confirm Password */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Confirm Password *</Text>
            <View style={styles.inputWrapper}>
              <Lock size={18} color="#475569" style={styles.fieldIcon} />
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor="#475569"
                secureTextEntry={!showConfirmPassword}
                autoCapitalize="none"
                value={formData.confirmPassword}
                onChangeText={(text) => setFormData({ ...formData, confirmPassword: text })}
              />
              <TouchableOpacity
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={styles.eyeToggle}
              >
                {showConfirmPassword ? (
                  <EyeOff size={18} color="#64748b" />
                ) : (
                  <Eye size={18} color="#64748b" />
                )}
              </TouchableOpacity>
            </View>
          </View>

          {/* Phone Number */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Phone Number *</Text>
            <View style={styles.inputWrapper}>
              <Smartphone size={18} color="#475569" style={styles.fieldIcon} />
              <TextInput
                style={styles.input}
                placeholder="+1 234 567 890"
                placeholderTextColor="#475569"
                keyboardType="phone-pad"
                value={formData.phoneNumber}
                onChangeText={(text) => setFormData({ ...formData, phoneNumber: text })}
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
                      formData.gender === g && styles.genderSelectedOption
                    ]}
                    onPress={() => setFormData({ ...formData, gender: g })}
                  >
                    <Text style={[
                      styles.genderText,
                      formData.gender === g && styles.genderSelectedText
                    ]}>
                      {g.charAt(0) + g.slice(1).toLowerCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={[styles.inputContainer, { width: 80 }]}>
              <Text style={styles.label}>Age *</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="25"
                  placeholderTextColor="#475569"
                  keyboardType="number-pad"
                  maxLength={3}
                  value={formData.age}
                  onChangeText={(text) => setFormData({ ...formData, age: text })}
                />
              </View>
            </View>
          </View>

          {/* Physically Challenged Toggle */}
          <View style={styles.toggleContainer}>
            <View style={styles.toggleTextContainer}>
              <Text style={styles.toggleTitle}>Accessibility Needs?</Text>
              <Text style={styles.toggleSubtitle}>Check this if you have physical challenges.</Text>
            </View>
            <Switch
              trackColor={{ false: '#1e293b', true: '#2563eb' }}
              thumbColor={formData.isPhysicallyChallenged ? '#ffffff' : '#94a3b8'}
              value={formData.isPhysicallyChallenged}
              onValueChange={(val) => setFormData({ 
                ...formData, 
                isPhysicallyChallenged: val,
                accessibilityDetails: val ? formData.accessibilityDetails : ''
              })}
            />
          </View>

          {/* Accessibility details input */}
          {formData.isPhysicallyChallenged && (
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Specify Accessibility Details *</Text>
              <View style={styles.textareaWrapper}>
                <TextInput
                  style={styles.textarea}
                  placeholder="Please describe any accessibility support or needs..."
                  placeholderTextColor="#475569"
                  multiline
                  numberOfLines={4}
                  value={formData.accessibilityDetails}
                  onChangeText={(text) => setFormData({ ...formData, accessibilityDetails: text })}
                />
              </View>
            </View>
          )}

          {/* Terms checkbox */}
          <TouchableOpacity 
            style={styles.checkboxContainer}
            activeOpacity={0.8}
            onPress={() => setFormData({ ...formData, agreedToTerms: !formData.agreedToTerms })}
          >
            <View style={[
              styles.checkbox,
              formData.agreedToTerms && styles.checkboxChecked
            ]}>
              {formData.agreedToTerms && <Text style={styles.checkmark}>✓</Text>}
            </View>
            <Text style={styles.checkboxLabel}>I agree to the Terms & Conditions</Text>
          </TouchableOpacity>

          {/* Submit button */}
          <TouchableOpacity 
            style={styles.btn}
            activeOpacity={0.8}
            onPress={handleRegister}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <Text style={styles.btnText}>Complete Registration</Text>
            )}
          </TouchableOpacity>
        </View>

      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default CustomerRegisterScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090d16',
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 40,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#131929',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 24,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
  },
  subtitle: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 6,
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
  errorIcon: {
    marginRight: 12,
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
  fieldIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    color: '#ffffff',
    fontSize: 15,
  },
  eyeToggle: {
    padding: 6,
    marginLeft: 8,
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
    backgroundColor: '#2563eb',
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
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
  },
  toggleTextContainer: {
    flex: 1,
    marginRight: 16,
  },
  toggleTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
  toggleSubtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 4,
  },
  textareaWrapper: {
    backgroundColor: '#131929',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    height: 120,
  },
  textarea: {
    flex: 1,
    color: '#ffffff',
    fontSize: 15,
    textAlignVertical: 'top',
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
    marginTop: 10,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#475569',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  checkboxChecked: {
    borderColor: '#2563eb',
    backgroundColor: '#2563eb',
  },
  checkmark: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '900',
  },
  checkboxLabel: {
    color: '#94a3b8',
    fontSize: 14,
  },
  btn: {
    height: 56,
    backgroundColor: '#2563eb',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 15,
    elevation: 3,
  },
  btnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
});
