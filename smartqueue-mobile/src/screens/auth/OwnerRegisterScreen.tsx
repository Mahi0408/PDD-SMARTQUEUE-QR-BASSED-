import React, { useState } from 'react';
import { 
  StyleSheet, Text, View, TextInput, TouchableOpacity, 
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView,
  Alert
} from 'react-native';
import { ArrowLeft, User, Store, Smartphone, MapPin, Lock, AlertCircle, Eye, EyeOff } from 'lucide-react-native';
import { registerOwner } from '../../api/services';

const OwnerRegisterScreen = ({ route, navigation }: any) => {
  const { email } = route.params || { email: '' };

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formData, setFormData] = useState({
    ownerName: '',
    shopName: '',
    password: '',
    confirmPassword: '',
    publicPhoneNumber: '',
    textAddress: '',
    shopCategory: 'CLINIC'
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRegister = async () => {
    // Validations
    if (!formData.ownerName || !formData.shopName || !formData.password || !formData.confirmPassword || !formData.publicPhoneNumber || !formData.textAddress) {
      setError('Please fill in all required fields');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const registerPayload = {
        ownerName: formData.ownerName,
        shopName: formData.shopName,
        email: email,
        password: formData.password,
        publicPhoneNumber: formData.publicPhoneNumber,
        textAddress: formData.textAddress,
        shopCategory: formData.shopCategory
      };

      await registerOwner(registerPayload);
      Alert.alert(
        'Success',
        'Shop Owner registered successfully! Please log in.',
        [{ text: 'OK', onPress: () => navigation.navigate('Login', { role: 'owner' }) }]
      );
    } catch (err: any) {
      console.error(err);
      const msg = err.response?.data?.message || err.message || 'Registration failed. Please check address formatting.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const categories = [
    { label: 'Clinic', value: 'CLINIC' },
    { label: 'Salon', value: 'SALON' },
    { label: 'Restaurant', value: 'RESTAURANT' },
    { label: 'Bank', value: 'BANK' },
    { label: 'Retail', value: 'RETAIL' },
    { label: 'Other', value: 'OTHER' }
  ];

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
          <Text style={styles.title}>Shop Owner Signup</Text>
          <Text style={styles.subtitle}>Complete your business details to register your shop.</Text>
        </View>

        {!!error && (
          <View style={styles.errorBox}>
            <AlertCircle size={20} color="#f87171" style={styles.errorIcon} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <View style={styles.form}>
          {/* Owner Name */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Owner Name *</Text>
            <View style={styles.inputWrapper}>
              <User size={18} color="#475569" style={styles.fieldIcon} />
              <TextInput
                style={styles.input}
                placeholder="e.g. John Doe"
                placeholderTextColor="#475569"
                value={formData.ownerName}
                onChangeText={(text) => setFormData({ ...formData, ownerName: text })}
              />
            </View>
          </View>

          {/* Shop Name */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Shop Name *</Text>
            <View style={styles.inputWrapper}>
              <Store size={18} color="#475569" style={styles.fieldIcon} />
              <TextInput
                style={styles.input}
                placeholder="e.g. Smart Clinic"
                placeholderTextColor="#475569"
                value={formData.shopName}
                onChangeText={(text) => setFormData({ ...formData, shopName: text })}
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

          {/* Public Phone Number */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Shop Phone Number *</Text>
            <View style={styles.inputWrapper}>
              <Smartphone size={18} color="#475569" style={styles.fieldIcon} />
              <TextInput
                style={styles.input}
                placeholder="+1 234 567 890"
                placeholderTextColor="#475569"
                keyboardType="phone-pad"
                value={formData.publicPhoneNumber}
                onChangeText={(text) => setFormData({ ...formData, publicPhoneNumber: text })}
              />
            </View>
          </View>

          {/* Business Category */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Shop Category</Text>
            <View style={styles.categoryList}>
              {categories.map((cat) => (
                <TouchableOpacity
                  key={cat.value}
                  style={[
                    styles.categoryBtn,
                    formData.shopCategory === cat.value && styles.categorySelectedBtn
                  ]}
                  activeOpacity={0.8}
                  onPress={() => setFormData({ ...formData, shopCategory: cat.value })}
                >
                  <Text style={[
                    styles.categoryText,
                    formData.shopCategory === cat.value && styles.categorySelectedText
                  ]}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Text Address */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Shop Address *</Text>
            <Text style={styles.addressTip}>Converted to GPS coordinates automatically.</Text>
            <View style={styles.addressWrapper}>
              <MapPin size={18} color="#475569" style={styles.fieldIcon} />
              <TextInput
                style={styles.input}
                placeholder="1600 Amphitheatre Parkway, Mountain View, CA"
                placeholderTextColor="#475569"
                multiline
                value={formData.textAddress}
                onChangeText={(text) => setFormData({ ...formData, textAddress: text })}
              />
            </View>
          </View>

          {/* Submit Button */}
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

export default OwnerRegisterScreen;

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
  categoryList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#131929',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  categorySelectedBtn: {
    backgroundColor: '#7c3aed',
    borderColor: '#7c3aed',
  },
  categoryText: {
    color: '#64748b',
    fontSize: 13,
    fontWeight: '600',
  },
  categorySelectedText: {
    color: '#ffffff',
  },
  addressTip: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 8,
    marginTop: -4,
  },
  addressWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#131929',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 80,
  },
  btn: {
    height: 56,
    backgroundColor: '#7c3aed',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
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
