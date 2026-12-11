import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TouchableOpacity, 
  ActivityIndicator, TextInput, Modal, Alert, Switch
} from 'react-native';
import { 
  ArrowLeft, Users, Clock, Play, UserPlus, BellRing, 
  PauseCircle, Check, X, ArrowRightCircle, SkipForward, QrCode, AlertCircle
} from 'lucide-react-native';
import { 
  getActiveQueueDetails, callNextToken, completeToken, recallToken, 
  holdToken, resumeToken, skipToken, moveTokenToRecovery, addWalkInToken 
} from '../../api/services';
import { ActiveQueueResponse, TokenResponse } from '../../types';
import QueueQRModal from '../../components/owner/QueueQRModal';

const ActiveQueueScreen = ({ route, navigation }: any) => {
  const { queueId } = route.params || {};

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [queueData, setQueueData] = useState<ActiveQueueResponse | null>(null);

  // Walk-In state
  const [isWalkInOpen, setIsWalkInOpen] = useState(false);
  const [walkInData, setWalkInData] = useState({ customerName: '', phoneNumber: '', priority: 'NORMAL' });
  const [addingWalkIn, setAddingWalkIn] = useState(false);

  // QR Modal state
  const [isQrOpen, setIsQrOpen] = useState(false);

  const fetchQueueDetails = async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const data = await getActiveQueueDetails(queueId);
      setQueueData(data);
    } catch (err: any) {
      console.error('Error fetching active queue details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueueDetails(true);

    const intervalId = setInterval(() => {
      fetchQueueDetails(false);
    }, 5000);

    return () => clearInterval(intervalId);
  }, [queueId]);

  const handleCallNext = async () => {
    try {
      await callNextToken(queueId);
      fetchQueueDetails();
    } catch (err: any) {
      Alert.alert('Call Next Failed', err.response?.data?.message || 'Failed to call next token.');
    }
  };

  const handleComplete = async (tokenId: string) => {
    try {
      await completeToken(tokenId);
      fetchQueueDetails();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to complete token.');
    }
  };

  const handleRecall = async (tokenId: string) => {
    try {
      await recallToken(tokenId);
      Alert.alert('Notified', 'Recall notification sent to customer!');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to recall customer.');
    }
  };

  const handleHold = async (tokenId: string) => {
    try {
      await holdToken(tokenId);
      fetchQueueDetails();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to hold token.');
    }
  };

  const handleMoveToRecovery = async (tokenId: string) => {
    try {
      await moveTokenToRecovery(tokenId);
      fetchQueueDetails();
      Alert.alert('Success', 'Token moved to recovery.');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to move to recovery.');
    }
  };

  const handleSkip = async (tokenId: string) => {
    try {
      await skipToken(tokenId);
      fetchQueueDetails();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to skip token.');
    }
  };

  const handleAddWalkIn = async () => {
    if (!walkInData.customerName) {
      Alert.alert('Validation Error', 'Customer Name is required.');
      return;
    }
    setAddingWalkIn(true);
    try {
      await addWalkInToken(queueId, {
        customerName: walkInData.customerName,
        phoneNumber: walkInData.phoneNumber,
        priority: walkInData.priority
      });
      setIsWalkInOpen(false);
      setWalkInData({ customerName: '', phoneNumber: '', priority: 'NORMAL' });
      fetchQueueDetails();
      Alert.alert('Success', 'Walk-in customer added successfully.');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to add walk-in.');
    } finally {
      setAddingWalkIn(false);
    }
  };

  if (loading && !queueData) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator color="#7c3aed" size="large" />
        <Text style={styles.loadingText}>Syncing live waiting lines...</Text>
      </View>
    );
  }

  if (!queueData) {
    return (
      <View style={styles.centerContainer}>
        <AlertCircle size={48} color="#ef4444" style={{ marginBottom: 16 }} />
        <Text style={styles.errorTitle}>Queue Not Found</Text>
        <TouchableOpacity style={styles.backHomeBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backHomeBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const waitingTokens = queueData.customers.filter(t => t.status === 'WAITING' || t.status === 'HOLD');
  const serving = queueData.currentServingToken;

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
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>{queueData.queueName}</Text>
          <Text style={styles.headerStatus}>{queueData.status}</Text>
        </View>
        <View style={{ width: 42 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        
        {/* Row: Stats Summary */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Waiting</Text>
            <Text style={styles.statVal}>{queueData.customersWaiting}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Est. Wait</Text>
            <Text style={styles.statVal}>{queueData.estimatedWaitingTime}m</Text>
          </View>
        </View>

        {/* Action Panel Buttons */}
        <View style={styles.btnRow}>
          <TouchableOpacity 
            style={[styles.btn, styles.callNextBtn]}
            activeOpacity={0.85}
            onPress={handleCallNext}
            disabled={queueData.status !== 'ACTIVE'}
          >
            <Play size={18} color="#ffffff" style={{ marginRight: 8 }} />
            <Text style={styles.btnText}>Call Next</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.btn, styles.walkInBtn]}
            activeOpacity={0.85}
            onPress={() => setIsWalkInOpen(true)}
          >
            <UserPlus size={18} color="#7c3aed" style={{ marginRight: 8 }} />
            <Text style={[styles.btnText, { color: '#7c3aed' }]}>Walk-In</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.btn, styles.qrBtn]}
            activeOpacity={0.85}
            onPress={() => setIsQrOpen(true)}
          >
            <QrCode size={18} color="#ffffff" style={{ marginRight: 8 }} />
            <Text style={styles.btnText}>Show QR</Text>
          </TouchableOpacity>
        </View>

        {/* Currently Serving Banner */}
        <Text style={styles.sectionHeader}>Currently Serving</Text>
        {serving ? (
          <View style={styles.servingCard}>
            <View style={styles.servingLeft}>
              <View style={styles.ticketBadge}>
                <Text style={styles.ticketBadgeText}>{serving.displayTokenNumber}</Text>
              </View>
              <Text style={styles.servingName} numberOfLines={1}>{serving.customerName}</Text>
            </View>
            <View style={styles.servingActions}>
              <TouchableOpacity style={styles.actionIconBtn} onPress={() => handleRecall(serving.tokenId)}>
                <BellRing size={16} color="#7c3aed" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionIconBtn} onPress={() => handleHold(serving.tokenId)}>
                <PauseCircle size={16} color="#f59e0b" />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionIconBtn, styles.doneBtn]} onPress={() => handleComplete(serving.tokenId)}>
                <Check size={16} color="#ffffff" />
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.noServingBox}>
            <Text style={styles.noServingText}>No active customer is currently being served.</Text>
          </View>
        )}

        {/* Waiting Line list */}
        <Text style={styles.sectionHeader}>Waiting Line ({waitingTokens.length})</Text>
        {waitingTokens.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>Queue line is empty.</Text>
          </View>
        ) : (
          waitingTokens.map(token => (
            <View key={token.tokenId} style={styles.tokenRow}>
              <View style={styles.tokenLeft}>
                <View style={styles.tokenBadge}>
                  <Text style={styles.tokenBadgeText}>{token.displayTokenNumber}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.tokenName} numberOfLines={1}>{token.customerName}</Text>
                  {token.status === 'HOLD' && <Text style={styles.holdTextBadge}>Late / Hold</Text>}
                </View>
              </View>
              <View style={styles.tokenActions}>
                <TouchableOpacity style={styles.tokenActionBtn} onPress={() => handleComplete(token.tokenId)}>
                  <Check size={14} color="#10b981" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.tokenActionBtn} onPress={() => handleMoveToRecovery(token.tokenId)}>
                  <ArrowRightCircle size={14} color="#f59e0b" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.tokenActionBtn} onPress={() => handleSkip(token.tokenId)}>
                  <SkipForward size={14} color="#ef4444" />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

      </ScrollView>

      {/* Walk-In Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={isWalkInOpen}
        onRequestClose={() => setIsWalkInOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Walk-In Customer</Text>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Customer Name *</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. John Doe"
                  placeholderTextColor="#475569"
                  value={walkInData.customerName}
                  onChangeText={(text) => setWalkInData({ ...walkInData, customerName: text })}
                />
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Phone Number (Optional)</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="+1..."
                  placeholderTextColor="#475569"
                  keyboardType="phone-pad"
                  value={walkInData.phoneNumber}
                  onChangeText={(text) => setWalkInData({ ...walkInData, phoneNumber: text })}
                />
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Priority</Text>
              <View style={styles.prioritySelector}>
                {['NORMAL', 'PRIORITY', 'EMERGENCY'].map(p => (
                  <TouchableOpacity
                    key={p}
                    style={[
                      styles.priorityOption,
                      walkInData.priority === p && styles.prioritySelectedOption
                    ]}
                    onPress={() => setWalkInData({ ...walkInData, priority: p })}
                  >
                    <Text style={[
                      styles.priorityText,
                      walkInData.priority === p && styles.prioritySelectedText
                    ]}>
                      {p.charAt(0) + p.slice(1).toLowerCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalBtn, styles.modalCancelBtn]}
                onPress={() => setIsWalkInOpen(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalBtn, styles.modalAddBtn]}
                onPress={handleAddWalkIn}
                disabled={addingWalkIn}
              >
                {addingWalkIn ? (
                  <ActivityIndicator color="#ffffff" size="small" />
                ) : (
                  <Text style={styles.modalAddText}>Add Customer</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* QR Modal */}
      <QueueQRModal 
        visible={isQrOpen}
        onClose={() => setIsQrOpen(false)}
        queueId={queueId}
        queueName={queueData.queueName}
      />
    </View>
  );
};

export default ActiveQueueScreen;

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
    marginTop: 12,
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
  headerTitleContainer: {
    alignItems: 'center',
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  headerStatus: {
    color: '#10b981',
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginTop: 2,
  },
  scrollContainer: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 40,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#131929',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1e293b',
    padding: 16,
    alignItems: 'center',
  },
  statLabel: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '500',
  },
  statVal: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '800',
    marginTop: 4,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 28,
  },
  btn: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  callNextBtn: {
    backgroundColor: '#7c3aed',
    shadowColor: '#7c3aed',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 3,
  },
  walkInBtn: {
    backgroundColor: 'rgba(124, 58, 237, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.2)',
  },
  qrBtn: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
  },
  btnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  sectionHeader: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
    marginTop: 8,
  },
  servingCard: {
    backgroundColor: 'rgba(34, 197, 94, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.15)',
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 28,
  },
  servingLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  ticketBadge: {
    backgroundColor: '#090d16',
    borderWidth: 1,
    borderColor: '#1e293b',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    marginRight: 12,
  },
  ticketBadgeText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '900',
  },
  servingName: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
    flex: 1,
  },
  servingActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#131929',
    borderWidth: 1,
    borderColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtn: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  noServingBox: {
    backgroundColor: '#131929',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginBottom: 28,
  },
  noServingText: {
    color: '#475569',
    fontSize: 13,
    fontWeight: '600',
  },
  emptyBox: {
    backgroundColor: '#131929',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1e293b',
    padding: 32,
    alignItems: 'center',
  },
  emptyText: {
    color: '#64748b',
    fontSize: 13,
    fontWeight: '500',
  },
  tokenRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#131929',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
  },
  tokenLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  tokenBadge: {
    backgroundColor: '#090d16',
    borderWidth: 1,
    borderColor: '#1e293b',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginRight: 10,
  },
  tokenBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  tokenName: {
    color: '#94a3b8',
    fontSize: 14,
    fontWeight: '700',
  },
  holdTextBadge: {
    color: '#eab308',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },
  tokenActions: {
    flexDirection: 'row',
    gap: 6,
  },
  tokenActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#090d16',
    borderWidth: 1,
    borderColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  backHomeBtn: {
    backgroundColor: '#131929',
    borderWidth: 1,
    borderColor: '#1e293b',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 16,
  },
  backHomeBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalContent: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#131929',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 24,
    padding: 24,
  },
  modalTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 20,
  },
  inputContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94a3b8',
    marginBottom: 6,
  },
  inputWrapper: {
    backgroundColor: '#090d16',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
    justifyContent: 'center',
  },
  input: {
    color: '#ffffff',
    fontSize: 14,
  },
  prioritySelector: {
    flexDirection: 'row',
    backgroundColor: '#090d16',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 12,
    padding: 3,
    height: 44,
  },
  priorityOption: {
    flex: 1,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prioritySelectedOption: {
    backgroundColor: '#7c3aed',
  },
  priorityText: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '600',
  },
  prioritySelectedText: {
    color: '#ffffff',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  modalBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelBtn: {
    backgroundColor: '#1e293b',
  },
  modalCancelText: {
    color: '#94a3b8',
    fontSize: 14,
    fontWeight: '700',
  },
  modalAddBtn: {
    backgroundColor: '#7c3aed',
  },
  modalAddText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});
