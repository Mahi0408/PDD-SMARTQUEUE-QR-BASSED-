import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { ArrowLeft, RotateCcw, Clock, ArrowDown, BellRing, Trash2, ShieldAlert } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  getMyBusiness, getRecoveryQueue, restoreRecoveryToken, 
  removeRecoveryToken, callRecoveryToken, moveRecoveryTokenToBottom 
} from '../../api/services';
import { RecoveryTokenResponse } from '../../types';

const RecoveryQueueScreen = ({ navigation }: any) => {
  const [loading, setLoading] = useState(true);
  const [businessId, setBusinessId] = useState('');
  const [recoveries, setRecoveries] = useState<RecoveryTokenResponse[]>([]);

  const fetchRecoveries = async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const userStr = await AsyncStorage.getItem('ownerUser');
      if (userStr) {
        const biz = await getMyBusiness();
        if (biz) {
          setBusinessId(biz.id);
          const data = await getRecoveryQueue(biz.id);
          setRecoveries(data);
        }
      }
    } catch (err) {
      console.error('Error fetching recovery queue:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecoveries(true);

    const intervalId = setInterval(() => {
      fetchRecoveries(false);
    }, 5000);

    return () => clearInterval(intervalId);
  }, []);

  const handleRestore = async (recoveryId: string) => {
    try {
      await restoreRecoveryToken(recoveryId);
      fetchRecoveries();
      Alert.alert('Success', 'Token restored to the top of the waitlist.');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to restore token.');
    }
  };

  const handleMoveToBottom = async (recoveryId: string) => {
    try {
      await moveRecoveryTokenToBottom(recoveryId);
      fetchRecoveries();
      Alert.alert('Success', 'Token moved to the bottom of the waitlist.');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to move to bottom.');
    }
  };

  const handleCall = async (recoveryId: string) => {
    try {
      await callRecoveryToken(recoveryId);
      Alert.alert('Success', 'Recovery notification triggered!');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to trigger call.');
    }
  };

  const handleRemove = async (recoveryId: string) => {
    Alert.alert('Archive Token', 'Mark this customer as not coming? This will archive the ticket.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Archive',
        style: 'destructive',
        onPress: async () => {
          try {
            await removeRecoveryToken(recoveryId);
            fetchRecoveries();
          } catch (err: any) {
            Alert.alert('Error', err.response?.data?.message || 'Failed to remove token.');
          }
        }
      }
    ]);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color="#94a3b8" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Recovery Queue</Text>
        <View style={{ width: 42 }} />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color="#7c3aed" size="large" />
          <Text style={styles.loadingText}>Syncing recovery list...</Text>
        </View>
      ) : recoveries.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconBg}>
            <RotateCcw size={36} color="#64748b" />
          </View>
          <Text style={styles.emptyTitle}>No Late Arrivals</Text>
          <Text style={styles.emptyDesc}>
            Skipped or late tokens will appear here so you can re-insert them later.
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
          {recoveries.map((item) => (
            <View key={item.recoveryId} style={styles.recoveryCard}>
              <View style={styles.cardTop}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={styles.customerName}>{item.customerName}</Text>
                  {item.customerPhone ? (
                    <Text style={styles.customerPhone}>{item.customerPhone}</Text>
                  ) : null}
                  <Text style={styles.reasonText}>{item.reason || 'Late arrival / Skipped'}</Text>
                </View>
                <View style={styles.originalTokenBadge}>
                  <Text style={styles.originalTokenText}>#{item.originalTokenNumber}</Text>
                </View>
              </View>

              <View style={styles.missedTimeRow}>
                <Clock size={12} color="#475569" style={{ marginRight: 6 }} />
                <Text style={styles.missedTimeText}>Missed: {item.missedTime}</Text>
              </View>

              {/* Actions Grid */}
              <View style={styles.actionsContainer}>
                <TouchableOpacity 
                  style={[styles.actionBtn, styles.restoreBtn]} 
                  onPress={() => handleRestore(item.recoveryId)}
                >
                  <RotateCcw size={12} color="#3b82f6" />
                  <Text style={[styles.actionText, { color: '#3b82f6' }]}>Restore Top</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.actionBtn, styles.bottomBtn]} 
                  onPress={() => handleMoveToBottom(item.recoveryId)}
                >
                  <ArrowDown size={12} color="#8b5cf6" />
                  <Text style={[styles.actionText, { color: '#8b5cf6' }]}>To Bottom</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.actionBtn, styles.callBtn]} 
                  onPress={() => handleCall(item.recoveryId)}
                >
                  <BellRing size={12} color="#10b981" />
                  <Text style={[styles.actionText, { color: '#10b981' }]}>Call</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.actionBtn, styles.removeBtn]} 
                  onPress={() => handleRemove(item.recoveryId)}
                >
                  <Trash2 size={12} color="#ef4444" />
                  <Text style={[styles.actionText, { color: '#ef4444' }]}>Archive</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
};

export default RecoveryQueueScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090d16',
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
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: '#64748b',
    fontSize: 14,
    marginTop: 12,
    fontWeight: '500',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  emptyIconBg: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#131929',
    borderWidth: 1,
    borderColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  emptyDesc: {
    color: '#64748b',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  scrollContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  recoveryCard: {
    backgroundColor: '#131929',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1e293b',
    padding: 16,
    marginBottom: 14,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  customerName: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
  customerPhone: {
    color: '#7c3aed',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  reasonText: {
    color: '#64748b',
    fontSize: 12,
    marginTop: 4,
  },
  originalTokenBadge: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  originalTokenText: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '800',
  },
  missedTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  missedTimeText: {
    color: '#475569',
    fontSize: 11,
    fontWeight: '600',
  },
  actionsContainer: {
    flexDirection: 'row',
    gap: 6,
  },
  actionBtn: {
    flex: 1,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 4,
  },
  restoreBtn: {
    backgroundColor: 'rgba(59, 130, 246, 0.05)',
    borderColor: 'rgba(59, 130, 246, 0.1)',
  },
  bottomBtn: {
    backgroundColor: 'rgba(139, 92, 246, 0.05)',
    borderColor: 'rgba(139, 92, 246, 0.1)',
  },
  callBtn: {
    backgroundColor: 'rgba(16, 185, 129, 0.05)',
    borderColor: 'rgba(16, 185, 129, 0.1)',
  },
  removeBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.05)',
    borderColor: 'rgba(239, 68, 68, 0.1)',
  },
  actionText: {
    fontSize: 10,
    fontWeight: '700',
  },
});
