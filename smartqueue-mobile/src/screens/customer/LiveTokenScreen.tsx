import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ActivityIndicator, TouchableOpacity, Alert, Modal, ScrollView } from 'react-native';
import { ArrowLeft, Clock, Users, LogOut, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react-native';
import { getTokenDetails, exitQueue } from '../../api/services';
import { TokenResponse } from '../../types';

const LiveTokenScreen = ({ route, navigation }: any) => {
  const { tokenId } = route.params || {};

  const [loading, setLoading] = useState(true);
  const [exiting, setExiting] = useState(false);
  const [token, setToken] = useState<TokenResponse | null>(null);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const fetchTokenDetails = async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const data = await getTokenDetails(tokenId);
      setToken(data);
    } catch (err: any) {
      console.warn('Error fetching token details:', err);
      // If error status is 404, the token might have expired/been deleted
      if (err.response?.status === 404) {
        Alert.alert('Token Expired', 'This token is no longer valid or has been cleared by the shop.', [
          { text: 'OK', onPress: () => navigation.navigate('CustomerApp') }
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTokenDetails(true);

    // Auto-polling: Refresh token status every 5 seconds
    const intervalId = setInterval(() => {
      fetchTokenDetails(false);
    }, 5000);

    return () => clearInterval(intervalId);
  }, [tokenId]);

  const handleExitQueue = async () => {
    setShowExitConfirm(false);
    setExiting(true);
    try {
      await exitQueue(tokenId);
      Alert.alert('Exited', 'You have successfully left the queue.', [
        { text: 'OK', onPress: () => navigation.navigate('CustomerApp') }
      ]);
    } catch (err: any) {
      console.warn('Error exiting queue:', err);
      const msg = err.response?.data?.message || err.message || 'Failed to exit queue.';
      Alert.alert('Error', msg);
    } finally {
      setExiting(false);
    }
  };

  if (loading && !token) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator color="#3b82f6" size="large" />
        <Text style={styles.loadingText}>Syncing token status...</Text>
      </View>
    );
  }

  if (!token) {
    return (
      <View style={styles.centerContainer}>
        <AlertCircle size={48} color="#ef4444" style={{ marginBottom: 16 }} />
        <Text style={styles.errorTitle}>Token Not Found</Text>
        <Text style={styles.errorSubtitle}>We couldn't retrieve details for this ticket.</Text>
        <TouchableOpacity 
          style={styles.backHomeBtn}
          onPress={() => navigation.navigate('CustomerApp')}
        >
          <Text style={styles.backHomeBtnText}>Go to Dashboard</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isCompletedOrExited = ['COMPLETED', 'CANCELLED', 'EXITED'].includes(token.status);
  const isServing = token.status === 'SERVING' || token.status === 'CALLED';

  const getStatusColor = (status: string) => {
    switch (status?.toUpperCase()) {
      case 'SERVING':
        return '#22c55e';
      case 'CALLED':
        return '#10b981';
      case 'HOLD':
        return '#eab308';
      case 'RECOVERY':
        return '#f59e0b';
      default:
        return '#3b82f6';
    }
  };

  const statusThemeColor = getStatusColor(token.status);

  return (
    <View style={styles.container}>
      {/* Header bar */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => {
            if (navigation.canGoBack()) {
              navigation.goBack();
            } else {
              navigation.navigate('CustomerApp');
            }
          }}
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color="#94a3b8" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Live Tracking</Text>
        <TouchableOpacity 
          style={styles.refreshBtn}
          onPress={() => fetchTokenDetails(true)}
          activeOpacity={0.7}
        >
          <RefreshCw size={18} color="#94a3b8" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        
        {/* Main Token Box */}
        <View style={[
          styles.card, 
          isServing && styles.servingCard,
          isCompletedOrExited && styles.completedCard
        ]}>
          <Text style={styles.bizName}>{token.customerName ? `Shop Queue Details` : 'SmartQueue'}</Text>
          <Text style={styles.queueName}>{token.displayTokenNumber ? `Token Tracker` : 'General Queue'}</Text>

          <View style={styles.ticketBox}>
            <Text style={styles.ticketLabel}>Your Ticket</Text>
            <Text style={styles.ticketNum}>
              {token.displayTokenNumber?.split('-')[1] || token.displayTokenNumber || (token.position != null ? String(token.position) : '-')}
            </Text>
            <Text style={styles.ticketFullNum}>{token.displayTokenNumber || ''}</Text>
          </View>

          <View style={styles.badgeRow}>
            <View style={[
              styles.statusBadge, 
              { backgroundColor: isCompletedOrExited ? '#334155' : statusThemeColor }
            ]}>
              <Text style={styles.statusText}>{token.status || 'WAITING'}</Text>
            </View>
          </View>

          {/* Serviced alert banner */}
          {isServing && (
            <View style={styles.servingBanner}>
              <CheckCircle2 size={24} color="#ffffff" style={{ marginRight: 10 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.servingTitle}>It's your turn!</Text>
                <Text style={styles.servingText}>Please proceed to the counter immediately.</Text>
              </View>
            </View>
          )}

          {/* Info stats */}
          {!isCompletedOrExited && !isServing && (
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Users size={20} color="#94a3b8" style={{ marginBottom: 4 }} />
                <Text style={styles.statNum}>{Math.max(0, (token.position ?? 1) - 1)}</Text>
                <Text style={styles.statLabel}>People Ahead</Text>
              </View>
              <View style={styles.statBox}>
                <Clock size={20} color="#3b82f6" style={{ marginBottom: 4 }} />
                <Text style={[styles.statNum, { color: '#3b82f6' }]}>{token.estimatedWaitingTime ?? 0}</Text>
                <Text style={styles.statLabel}>Est. Wait (min)</Text>
              </View>
            </View>
          )}
        </View>

        {/* Exit Queue options */}
        {!isCompletedOrExited && !isServing && (
          <TouchableOpacity 
            style={styles.exitBtn}
            activeOpacity={0.8}
            onPress={() => setShowExitConfirm(true)}
            disabled={exiting}
          >
            {exiting ? (
              <ActivityIndicator color="#f87171" size="small" />
            ) : (
              <>
                <LogOut size={16} color="#f87171" style={{ marginRight: 8 }} />
                <Text style={styles.exitBtnText}>Exit Queue</Text>
              </>
            )}
          </TouchableOpacity>
        )}

      </ScrollView>

      {/* Leave queue confirmation Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={showExitConfirm}
        onRequestClose={() => setShowExitConfirm(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <AlertCircle size={44} color="#ef4444" style={{ marginBottom: 12 }} />
            <Text style={styles.modalTitle}>Leave Queue?</Text>
            <Text style={styles.modalDesc}>
              If you exit now, you will lose your spot and need to scan again to join from the back.
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalBtn, styles.modalCancelBtn]}
                onPress={() => setShowExitConfirm(false)}
              >
                <Text style={styles.modalCancelText}>Keep Position</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalBtn, styles.modalExitBtn]}
                onPress={handleExitQueue}
              >
                <Text style={styles.modalExitText}>Exit Queue</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default LiveTokenScreen;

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
  refreshBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#131929',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  scrollContainer: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 40,
    alignItems: 'center',
  },
  card: {
    width: '100%',
    backgroundColor: '#131929',
    borderRadius: 32,
    borderWidth: 1,
    borderColor: '#1e293b',
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.3,
    shadowRadius: 25,
    elevation: 8,
  },
  servingCard: {
    borderColor: 'rgba(34, 197, 94, 0.3)',
    backgroundColor: 'rgba(34, 197, 94, 0.02)',
  },
  completedCard: {
    opacity: 0.8,
  },
  bizName: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  queueName: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 4,
    textAlign: 'center',
  },
  ticketBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 24,
    width: '100%',
    paddingVertical: 32,
    alignItems: 'center',
    marginTop: 24,
  },
  ticketLabel: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  ticketNum: {
    color: '#ffffff',
    fontSize: 64,
    fontWeight: '900',
    letterSpacing: -2,
    marginTop: 8,
  },
  ticketFullNum: {
    color: '#475569',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  badgeRow: {
    marginTop: 20,
    marginBottom: 20,
  },
  statusBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
  },
  statusText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  servingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#22c55e',
    borderRadius: 20,
    padding: 16,
    width: '100%',
    marginTop: 10,
    shadowColor: '#22c55e',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 3,
  },
  servingTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
  servingText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    width: '100%',
    marginTop: 10,
    gap: 16,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#090d16',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
  },
  statNum: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '800',
  },
  statLabel: {
    color: '#475569',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },
  exitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 32,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(239, 68, 68, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.1)',
  },
  exitBtnText: {
    color: '#f87171',
    fontSize: 14,
    fontWeight: '700',
  },
  errorTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  errorSubtitle: {
    color: '#64748b',
    fontSize: 14,
    marginTop: 8,
    marginBottom: 24,
  },
  backHomeBtn: {
    backgroundColor: '#131929',
    borderWidth: 1,
    borderColor: '#1e293b',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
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
    alignItems: 'center',
  },
  modalTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  modalDesc: {
    color: '#64748b',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
    lineHeight: 18,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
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
  modalExitBtn: {
    backgroundColor: '#ef4444',
  },
  modalExitText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});
