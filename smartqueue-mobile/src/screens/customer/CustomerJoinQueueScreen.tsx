import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { ArrowLeft, CheckCircle2, Users, Clock, AlertTriangle, ShieldCheck } from 'lucide-react-native';
import { validatePublicQRCode, joinQueue } from '../../api/services';
import { PublicQRCodeResponse } from '../../types';

const CustomerJoinQueueScreen = ({ route, navigation }: any) => {
  const { publicIdentifier, queueId: paramQueueId } = route.params || {};

  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [qrData, setQrData] = useState<PublicQRCodeResponse | null>(null);
  const [queueId, setQueueId] = useState<string>(paramQueueId || '');

  useEffect(() => {
    const fetchQRDetails = async () => {
      try {
        if (publicIdentifier) {
          const data = await validatePublicQRCode(publicIdentifier);
          setQrData(data);
          if (data.queueId) {
            setQueueId(data.queueId);
          }
        } else if (paramQueueId) {
          // If direct queue ID was passed, mock basic display structure for visual consistency
          setQrData({
            qrId: '',
            businessId: '',
            businessName: 'SmartQueue Service',
            queueId: paramQueueId,
            queueName: 'Selected Service Queue',
            businessStatus: 'OPEN',
            qrStatus: 'ACTIVE',
            estimatedWaitingTime: 5,
            currentWaitingCount: 0,
            type: 'QUEUE'
          });
        }
      } catch (err: any) {
        console.error('Error validating QR:', err);
        setError(err.response?.data?.message || 'Invalid or inactive QR code.');
      } finally {
        setLoading(false);
      }
    };

    fetchQRDetails();
  }, [publicIdentifier, paramQueueId]);

  const handleConfirmJoin = async () => {
    if (!queueId) {
      Alert.alert('Error', 'Queue ID is missing. Cannot join queue.');
      return;
    }

    setJoining(true);
    try {
      const response = await joinQueue(queueId);
      navigation.navigate('LiveToken', { tokenId: response.tokenId });
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Failed to join queue. Please try again.';
      Alert.alert('Queue Join Failed', msg);
    } finally {
      setJoining(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator color="#3b82f6" size="large" />
        <Text style={styles.loadingText}>Validating queue details...</Text>
      </View>
    );
  }

  if (error || !qrData) {
    return (
      <View style={styles.centerContainer}>
        <AlertTriangle size={64} color="#ef4444" style={{ marginBottom: 16 }} />
        <Text style={styles.errorTitle}>Invalid QR Code</Text>
        <Text style={styles.errorSubtitle}>{error || "We couldn't validate this QR code."}</Text>
        <TouchableOpacity 
          style={styles.backHomeBtn}
          onPress={() => {
            if (navigation.canGoBack()) {
              navigation.goBack();
            } else {
              navigation.navigate('CustomerApp');
            }
          }}
        >
          <Text style={styles.backHomeBtnText}>Go to Dashboard</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const { businessName, queueName, businessStatus, qrStatus, estimatedWaitingTime, currentWaitingCount } = qrData;
  const isClosed = businessStatus !== 'OPEN';
  const isActive = qrStatus === 'ACTIVE';

  return (
    <View style={styles.container}>
      {/* Back button */}
      <TouchableOpacity 
        style={styles.backButton}
        onPress={() => navigation.goBack()}
        activeOpacity={0.7}
      >
        <ArrowLeft size={20} color="#94a3b8" />
      </TouchableOpacity>

      <View style={styles.content}>
        <View style={styles.iconHeader}>
          <View style={styles.iconBg}>
            <ShieldCheck size={36} color="#3b82f6" />
          </View>
        </View>

        <Text style={styles.bizName}>{businessName}</Text>
        <View style={[
          styles.badge, 
          { backgroundColor: isClosed ? 'rgba(239, 68, 68, 0.1)' : 'rgba(34, 197, 94, 0.1)' }
        ]}>
          <Text style={[styles.badgeText, { color: isClosed ? '#ef4444' : '#22c55e' }]}>
            Shop is {businessStatus}
          </Text>
        </View>

        {!!queueName && (
          <View style={styles.targetQueueBox}>
            <Text style={styles.targetLabel}>Target Service Queue</Text>
            <Text style={styles.targetVal}>{queueName}</Text>
          </View>
        )}

        <View style={styles.statsContainer}>
          <View style={styles.statBox}>
            <Users size={24} color="#64748b" style={{ marginBottom: 8 }} />
            <Text style={styles.statValNum}>{currentWaitingCount}</Text>
            <Text style={styles.statValLabel}>Waiting</Text>
          </View>
          <View style={styles.statBox}>
            <Clock size={24} color="#64748b" style={{ marginBottom: 8 }} />
            <Text style={styles.statValNum}>{estimatedWaitingTime}m</Text>
            <Text style={styles.statValLabel}>Est. Wait</Text>
          </View>
        </View>

        {!isActive ? (
          <View style={styles.warningBox}>
            <AlertTriangle size={20} color="#eab308" style={{ marginRight: 10 }} />
            <Text style={styles.warningText}>This QR code is currently inactive and cannot accept new entries.</Text>
          </View>
        ) : (
          <TouchableOpacity 
            style={[styles.joinBtn, isClosed && styles.disabledJoinBtn]}
            activeOpacity={0.8}
            onPress={handleConfirmJoin}
            disabled={isClosed || joining}
          >
            {joining ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <Text style={styles.joinBtnText}>
                {isClosed ? 'Business Closed' : 'Confirm & Join Queue'}
              </Text>
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

export default CustomerJoinQueueScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090d16',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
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
  content: {
    width: '100%',
    backgroundColor: '#131929',
    borderRadius: 32,
    borderWidth: 1,
    borderColor: '#1e293b',
    padding: 28,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.4,
    shadowRadius: 30,
    elevation: 8,
  },
  iconHeader: {
    marginBottom: 20,
  },
  iconBg: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bizName: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    marginTop: 10,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  targetQueueBox: {
    backgroundColor: 'rgba(59, 130, 246, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.15)',
    borderRadius: 16,
    width: '100%',
    padding: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  targetLabel: {
    color: '#3b82f6',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  targetVal: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 6,
  },
  statsContainer: {
    flexDirection: 'row',
    width: '100%',
    marginTop: 24,
    marginBottom: 28,
    gap: 16,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#090d16',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  statValNum: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '800',
  },
  statValLabel: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '500',
    marginTop: 4,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(234, 179, 8, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(234, 179, 8, 0.1)',
    borderRadius: 14,
    padding: 14,
  },
  warningText: {
    color: '#facc15',
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
    lineHeight: 18,
  },
  joinBtn: {
    width: '100%',
    height: 56,
    backgroundColor: '#3b82f6',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 15,
    elevation: 3,
  },
  disabledJoinBtn: {
    backgroundColor: '#1e293b',
    shadowOpacity: 0,
    elevation: 0,
  },
  joinBtnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  errorTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 12,
  },
  errorSubtitle: {
    color: '#64748b',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  backHomeBtn: {
    backgroundColor: '#131929',
    borderWidth: 1,
    borderColor: '#1e293b',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
  },
  backHomeBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});
