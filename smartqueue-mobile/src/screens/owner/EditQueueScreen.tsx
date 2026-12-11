import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, Text, View, TextInput, TouchableOpacity, 
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView,
  Switch, Alert
} from 'react-native';
import { ArrowLeft, ListOrdered, FileText, Users, Clock, AlertCircle } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getMyBusiness, getOwnerQueues, updateQueue } from '../../api/services';

const EditQueueScreen = ({ route, navigation }: any) => {
  const { queueId } = route.params || {};

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [businessId, setBusinessId] = useState('');
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    maximumCapacity: '100',
    averageServiceTime: '10',
    startTime: '09:00 AM',
    endTime: '09:00 PM',
    priorityEnabled: false,
    instructions: ''
  });

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchQueueDetails = async () => {
      try {
        const biz = await getMyBusiness();
        if (biz) {
          setBusinessId(biz.id);
          const queues = await getOwnerQueues(biz.id);
          const currentQueue = queues.find(q => q.queueId === queueId);

          if (currentQueue) {
            setFormData({
              name: currentQueue.name,
              description: currentQueue.description || '',
              maximumCapacity: currentQueue.maximumCapacity?.toString() || '100',
              averageServiceTime: currentQueue.averageServiceTime?.toString() || '10',
              startTime: currentQueue.startTime || '09:00 AM',
              endTime: currentQueue.endTime || '09:00 PM',
              priorityEnabled: currentQueue.priorityEnabled || false,
              instructions: currentQueue.instructions || ''
            });
          } else {
            Alert.alert('Error', 'Queue details could not be found.');
            navigation.goBack();
          }
        }
      } catch (err) {
        console.error('Error fetching queue details:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchQueueDetails();
  }, [queueId]);

  const handleUpdate = async () => {
    if (!formData.name || !formData.maximumCapacity || !formData.averageServiceTime) {
      setError('Please fill in all required fields');
      return;
    }

    const capacity = parseInt(formData.maximumCapacity);
    const serviceTime = parseInt(formData.averageServiceTime);

    if (isNaN(capacity) || capacity <= 0) {
      setError('Please enter a valid maximum capacity');
      return;
    }

    if (isNaN(serviceTime) || serviceTime <= 0) {
      setError('Please enter a valid average service time');
      return;
    }

    setError(null);
    setSaving(true);

    try {
      await updateQueue(queueId, {
        name: formData.name,
        description: formData.description,
        maximumCapacity: capacity,
        averageServiceTime: serviceTime,
        startTime: formData.startTime,
        endTime: formData.endTime,
        priorityEnabled: formData.priorityEnabled,
        instructions: formData.instructions
      });

      Alert.alert('Success', 'Queue updated successfully!', [
        { 
          text: 'OK', 
          onPress: () => {
            if (navigation.canGoBack()) {
              navigation.goBack();
            } else {
              navigation.navigate('OwnerApp', { screen: 'QueueManagement' });
            }
          }
        }
      ]);
    } catch (err: any) {
      console.warn('Error updating queue:', err);
      setError(err.response?.data?.message || err.message || 'Failed to update queue.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator color="#7c3aed" size="large" />
        <Text style={styles.loadingText}>Fetching details...</Text>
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
        <Text style={styles.headerTitle}>Edit Queue Settings</Text>
        <View style={{ width: 42 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        
        {!!error && (
          <View style={styles.errorBox}>
            <AlertCircle size={20} color="#f87171" style={styles.iconMargin} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <View style={styles.form}>
          {/* Queue Name */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Queue Name *</Text>
            <View style={styles.inputWrapper}>
              <ListOrdered size={18} color="#475569" style={styles.fieldIcon} />
              <TextInput
                style={styles.input}
                value={formData.name}
                onChangeText={(text) => { setFormData({ ...formData, name: text }); setError(null); }}
              />
            </View>
          </View>

          {/* Description */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Queue Description</Text>
            <View style={styles.inputWrapper}>
              <FileText size={18} color="#475569" style={styles.fieldIcon} />
              <TextInput
                style={styles.input}
                value={formData.description}
                onChangeText={(text) => setFormData({ ...formData, description: text })}
              />
            </View>
          </View>

          {/* Maximum Capacity & Avg Service Time */}
          <View style={styles.row}>
            <View style={[styles.inputContainer, { flex: 1, marginRight: 12 }]}>
              <Text style={styles.label}>Max Capacity *</Text>
              <View style={styles.inputWrapper}>
                <Users size={16} color="#475569" style={{ marginRight: 8 }} />
                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  value={formData.maximumCapacity}
                  onChangeText={(text) => { setFormData({ ...formData, maximumCapacity: text }); setError(null); }}
                />
              </View>
            </View>

            <View style={[styles.inputContainer, { flex: 1 }]}>
              <Text style={styles.label}>Avg Service (min) *</Text>
              <View style={styles.inputWrapper}>
                <Clock size={16} color="#475569" style={{ marginRight: 8 }} />
                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  value={formData.averageServiceTime}
                  onChangeText={(text) => { setFormData({ ...formData, averageServiceTime: text }); setError(null); }}
                />
              </View>
            </View>
          </View>

          {/* Timing details */}
          <View style={styles.row}>
            <View style={[styles.inputContainer, { flex: 1, marginRight: 12 }]}>
              <Text style={styles.label}>Start Time</Text>
              <View style={styles.inputWrapper}>
                <Clock size={16} color="#475569" style={{ marginRight: 8 }} />
                <TextInput
                  style={styles.input}
                  value={formData.startTime}
                  onChangeText={(text) => setFormData({ ...formData, startTime: text })}
                />
              </View>
            </View>

            <View style={[styles.inputContainer, { flex: 1 }]}>
              <Text style={styles.label}>End Time</Text>
              <View style={styles.inputWrapper}>
                <Clock size={16} color="#475569" style={{ marginRight: 8 }} />
                <TextInput
                  style={styles.input}
                  value={formData.endTime}
                  onChangeText={(text) => setFormData({ ...formData, endTime: text })}
                />
              </View>
            </View>
          </View>

          {/* Priority Support Toggle */}
          <View style={styles.toggleContainer}>
            <View style={styles.toggleTextContainer}>
              <Text style={styles.toggleTitle}>Enable Priority Queues</Text>
              <Text style={styles.toggleSubtitle}>Allows senior citizens or emergency tickets to skip ahead.</Text>
            </View>
            <Switch
              trackColor={{ false: '#1e293b', true: '#7c3aed' }}
              thumbColor={formData.priorityEnabled ? '#ffffff' : '#94a3b8'}
              value={formData.priorityEnabled}
              onValueChange={(val) => setFormData({ ...formData, priorityEnabled: val })}
            />
          </View>

          {/* Instructions */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Queue Instructions</Text>
            <View style={styles.textareaWrapper}>
              <TextInput
                style={styles.textarea}
                multiline
                numberOfLines={3}
                value={formData.instructions}
                onChangeText={(text) => setFormData({ ...formData, instructions: text })}
              />
            </View>
          </View>

          {/* Save Button */}
          <TouchableOpacity 
            style={styles.btn}
            activeOpacity={0.8}
            onPress={handleUpdate}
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

export default EditQueueScreen;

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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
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
    height: 100,
  },
  textarea: {
    flex: 1,
    color: '#ffffff',
    fontSize: 15,
    textAlignVertical: 'top',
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
