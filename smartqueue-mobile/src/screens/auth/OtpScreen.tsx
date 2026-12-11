import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, Text, View, TextInput, TouchableOpacity, 
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView
} from 'react-native';
import { ArrowLeft, KeyRound, AlertCircle, CheckCircle2 } from 'lucide-react-native';
import { sendOtp, verifyOtp } from '../../api/services';

const OtpScreen = ({ route, navigation }: any) => {
  const { email, role } = route.params || { email: '', role: 'customer' };
  const cleanEmail = (email || '').trim().toLowerCase();
  const isCustomer = role === 'customer';

  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(60);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleVerifyOtp = async () => {
    const cleanOtp = otp.trim();
    if (!cleanOtp) {
      setError('Verification code is required');
      return;
    }

    if (cleanOtp.length < 6) {
      setError('Please enter the 6-digit verification code');
      return;
    }

    setError(null);
    setInfo(null);
    setLoading(true);

    try {
      await verifyOtp(cleanEmail, cleanOtp, isCustomer ? 'CUSTOMER' : 'OWNER');
      if (isCustomer) {
        navigation.navigate('CustomerRegisterDetails', { email: cleanEmail });
      } else {
        navigation.navigate('OwnerRegisterDetails', { email: cleanEmail });
      }
    } catch (err: any) {
      console.error(err);
      const data = err.response?.data;
      const msg = (typeof data === 'string' ? data : data?.message) || err.message || 'OTP verification failed. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0 || resending) return;
    setError(null);
    setInfo(null);
    setResending(true);

    try {
      await sendOtp(cleanEmail, isCustomer ? 'CUSTOMER' : 'OWNER');
      setCooldown(60);
      setInfo('A new verification code has been sent to your email.');
    } catch (err: any) {
      console.error(err);
      const data = err.response?.data;
      const msg = (typeof data === 'string' ? data : data?.message) || err.message || 'Failed to resend OTP.';
      setError(msg);
    } finally {
      setResending(false);
    }
  };

  const themeColor = isCustomer ? '#3b82f6' : '#7c3aed';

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
          <Text style={styles.title}>Verify Email</Text>
          <Text style={styles.subtitle}>
            We've sent a 6-digit OTP code to <Text style={styles.emailHighlight}>{cleanEmail}</Text>. Please enter it below.
          </Text>
        </View>

        {!!error && (
          <View style={styles.errorBox}>
            <AlertCircle size={20} color="#f87171" style={styles.errorIcon} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {!!info && (
          <View style={styles.infoBox}>
            <CheckCircle2 size={20} color="#34d399" style={styles.errorIcon} />
            <Text style={styles.infoText}>{info}</Text>
          </View>
        )}

        <View style={styles.form}>
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Verification Code</Text>
            <View style={styles.inputWrapper}>
              <KeyRound size={18} color="#475569" style={styles.fieldIcon} />
              <TextInput
                style={styles.input}
                placeholder="Enter 6-digit OTP"
                placeholderTextColor="#475569"
                keyboardType="number-pad"
                maxLength={6}
                value={otp}
                onChangeText={(text) => { setOtp(text); setError(null); }}
              />
            </View>
          </View>

          <TouchableOpacity 
            style={[styles.btn, { backgroundColor: themeColor }]}
            activeOpacity={0.8}
            onPress={handleVerifyOtp}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <Text style={styles.btnText}>Verify Code</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.resendBtn}
            activeOpacity={0.7}
            onPress={handleResendOtp}
            disabled={cooldown > 0 || resending}
          >
            {resending ? (
              <ActivityIndicator color={themeColor} size="small" />
            ) : (
              <Text style={[styles.resendText, cooldown > 0 ? styles.resendDisabled : { color: themeColor }]}>
                {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend Verification Code'}
              </Text>
            )}
          </TouchableOpacity>
        </View>

      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default OtpScreen;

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
    justifyContent: 'center',
  },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 20,
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#131929',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
    marginTop: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 20,
  },
  emailHighlight: {
    color: '#ffffff',
    fontWeight: '600',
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
    letterSpacing: 2,
  },
  btn: {
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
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
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(52, 211, 153, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.25)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  infoText: {
    color: '#34d399',
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  resendBtn: {
    marginTop: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  resendText: {
    fontSize: 14,
    fontWeight: '600',
  },
  resendDisabled: {
    color: '#64748b',
  },
});
