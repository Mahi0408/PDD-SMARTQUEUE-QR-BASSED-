import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, Text, View, TextInput, TouchableOpacity, 
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView,
  Switch, Alert
} from 'react-native';
import { ArrowLeft, Store, Smartphone, MapPin, Clock, AlertCircle, FileText, CheckCircle2 } from 'lucide-react-native';
import { getMyBusiness, registerBusiness, updateBusiness, updateBusinessStatus } from '../../api/services';
import { BusinessResponse } from '../../types';

const BusinessProfileScreen = ({ navigation }: any) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [business, setBusiness] = useState<BusinessResponse | null>(null);
  
  const [formData, setFormData] = useState({
    businessName: '',
    businessCategory: 'CLINIC',
    businessAddress: '',
    phoneNumber: '',
    businessDescription: '',
    openingTime: '09:00 AM',
    closingTime: '09:00 PM',
    status: 'ACTIVE'
  });

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const fetchBusinessDetails = async () => {
    try {
      const data = await getMyBusiness();
      if (data) {
        setBusiness(data);
        
        // Flatten address details
        let flatAddr = '';
        if (data.address) {
          const parts = [];
          if (data.address.doorNumber) parts.push(data.address.doorNumber);
          if (data.address.street) parts.push(data.address.street);
          if (data.address.area) parts.push(data.address.area);
          if (data.address.city) parts.push(data.address.city);
          if (data.address.state) parts.push(data.address.state);
          if (data.address.country) parts.push(data.address.country);
          if (data.address.pincode) parts.push(data.address.pincode);
          flatAddr = parts.join(', ');
        }

        setFormData({
          businessName: data.businessName,
          businessCategory: data.businessCategory,
          businessAddress: flatAddr,
          phoneNumber: data.phoneNumber || '',
          businessDescription: data.businessDescription || '',
          openingTime: data.timings?.openingTime || '09:00 AM',
          closingTime: data.timings?.closingTime || '09:00 PM',
          status: data.status || 'ACTIVE'
        });
      }
    } catch (err) {
      console.error('Error fetching business details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBusinessDetails();
  }, []);

  const handleSave = async () => {
    if (!formData.businessName || !formData.businessAddress || !formData.phoneNumber) {
      setError('Please fill in all required fields');
      return;
    }

    setError(null);
    setSuccess(false);
    setSaving(true);

    try {
      if (business) {
        // Update existing business profile
        const updatePayload = {
          businessName: formData.businessName,
          businessCategory: formData.businessCategory,
          businessAddress: formData.businessAddress,
          phoneNumber: formData.phoneNumber,
          businessDescription: formData.businessDescription,
          openingTime: formData.openingTime,
          closingTime: formData.closingTime
        };

        const updatedBiz = await updateBusiness(updatePayload);
        setBusiness(updatedBiz);

        // Update status if it changed
        if (business.status !== formData.status) {
          await updateBusinessStatus(formData.status);
        }

        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
        Alert.alert('Success', 'Business details updated!');
      } else {
        // Register business
        const regPayload = {
          businessName: formData.businessName,
          businessCategory: formData.businessCategory,
          businessAddress: formData.businessAddress,
          phoneNumber: formData.phoneNumber,
          businessDescription: formData.businessDescription,
          openingTime: formData.openingTime,
          closingTime: formData.closingTime
        };

        const newBiz = await registerBusiness(regPayload);
        setBusiness(newBiz);
        Alert.alert('Success', 'Business registered successfully!');
        if (navigation.canGoBack()) {
          navigation.goBack();
        } else {
          navigation.navigate('OwnerApp');
        }
      }
    } catch (err: any) {
      console.warn('Error saving business details:', err);
      setError(err.response?.data?.message || err.message || 'Failed to save business details.');
    } finally {
      setSaving(false);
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

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator color="#7c3aed" size="large" />
        <Text style={styles.loadingText}>Fetching shop details...</Text>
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
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color="#94a3b8" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{business ? 'Manage Shop' : 'Register Shop'}</Text>
        <View style={{ width: 42 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        {!!success && (
          <View style={styles.successBox}>
            <CheckCircle2 size={20} color="#22c55e" style={styles.iconMargin} />
            <Text style={styles.successText}>Business changes saved successfully.</Text>
          </View>
        )}

        {!!error && (
          <View style={styles.errorBox}>
            <AlertCircle size={20} color="#f87171" style={styles.iconMargin} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <View style={styles.form}>
          {/* Shop Name */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Business Name *</Text>
            <View style={styles.inputWrapper}>
              <Store size={18} color="#475569" style={styles.fieldIcon} />
              <TextInput
                style={styles.input}
                value={formData.businessName}
                onChangeText={(text) => { setFormData({ ...formData, businessName: text }); setError(null); }}
              />
            </View>
          </View>

          {/* Business Category */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Business Category</Text>
            <View style={styles.categoryList}>
              {categories.map((cat) => (
                <TouchableOpacity
                  key={cat.value}
                  style={[
                    styles.categoryBtn,
                    formData.businessCategory === cat.value && styles.categorySelectedBtn
                  ]}
                  activeOpacity={0.85}
                  onPress={() => setFormData({ ...formData, businessCategory: cat.value })}
                >
                  <Text style={[
                    styles.categoryText,
                    formData.businessCategory === cat.value && styles.categorySelectedText
                  ]}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Phone Number */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Contact Phone Number *</Text>
            <View style={styles.inputWrapper}>
              <Smartphone size={18} color="#475569" style={styles.fieldIcon} />
              <TextInput
                style={styles.input}
                keyboardType="phone-pad"
                value={formData.phoneNumber}
                onChangeText={(text) => { setFormData({ ...formData, phoneNumber: text }); setError(null); }}
              />
            </View>
          </View>

          {/* Address */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Shop Address *</Text>
            <Text style={styles.addressTip}>Nominatim Geocoding converts address into GPS latitude/longitude automatically.</Text>
            <View style={styles.addressWrapper}>
              <MapPin size={18} color="#475569" style={styles.fieldIcon} />
              <TextInput
                style={styles.input}
                multiline
                value={formData.businessAddress}
                onChangeText={(text) => { setFormData({ ...formData, businessAddress: text }); setError(null); }}
              />
            </View>
          </View>

          {/* Timing details */}
          <View style={styles.row}>
            <View style={[styles.inputContainer, { flex: 1, marginRight: 12 }]}>
              <Text style={styles.label}>Opening Time</Text>
              <View style={styles.inputWrapper}>
                <Clock size={16} color="#475569" style={{ marginRight: 8 }} />
                <TextInput
                  style={styles.input}
                  value={formData.openingTime}
                  onChangeText={(text) => setFormData({ ...formData, openingTime: text })}
                />
              </View>
            </View>

            <View style={[styles.inputContainer, { flex: 1 }]}>
              <Text style={styles.label}>Closing Time</Text>
              <View style={styles.inputWrapper}>
                <Clock size={16} color="#475569" style={{ marginRight: 8 }} />
                <TextInput
                  style={styles.input}
                  value={formData.closingTime}
                  onChangeText={(text) => setFormData({ ...formData, closingTime: text })}
                />
              </View>
            </View>
          </View>

          {/* Business Description */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Shop Description</Text>
            <View style={styles.textareaWrapper}>
              <FileText size={18} color="#475569" style={styles.textareaIcon} />
              <TextInput
                style={styles.textarea}
                placeholder="Write a brief description about your business..."
                placeholderTextColor="#475569"
                multiline
                numberOfLines={4}
                value={formData.businessDescription}
                onChangeText={(text) => setFormData({ ...formData, businessDescription: text })}
              />
            </View>
          </View>

          {/* Toggle status if shop is registered */}
          {business && (
            <View style={styles.toggleContainer}>
              <View style={styles.toggleTextContainer}>
                <Text style={styles.toggleTitle}>Store Status</Text>
                <Text style={styles.toggleSubtitle}>Toggle if your store is currently open or closed.</Text>
              </View>
              <Switch
                trackColor={{ false: '#1e293b', true: '#7c3aed' }}
                thumbColor={formData.status === 'ACTIVE' ? '#ffffff' : '#94a3b8'}
                value={formData.status === 'ACTIVE'}
                onValueChange={(val) => setFormData({ 
                  ...formData, 
                  status: val ? 'ACTIVE' : 'INACTIVE' 
                })}
              />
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
              <Text style={styles.btnText}>{business ? 'Save Shop Profile' : 'Register Shop'}</Text>
            )}
          </TouchableOpacity>
        </View>

      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default BusinessProfileScreen;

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
  backButton: {
    width: 42,
    height: 42,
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
  fieldIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    color: '#ffffff',
    fontSize: 15,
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  textareaWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#131929',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    height: 120,
  },
  textareaIcon: {
    marginRight: 12,
    marginTop: 2,
  },
  textarea: {
    flex: 1,
    color: '#ffffff',
    fontSize: 15,
    textAlignVertical: 'top',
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
