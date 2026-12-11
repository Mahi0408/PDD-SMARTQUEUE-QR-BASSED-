import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { 
  ArrowLeft, Plus, Play, Pause, Trash2, Edit2, PlayCircle, 
  Square, ShieldAlert, Users, Ticket, HelpCircle, ListOrdered, QrCode
} from 'lucide-react-native';
import { 
  getMyBusiness, getOwnerQueues, activateQueue, pauseQueue, 
  resumeQueue, closeQueue, deleteQueue 
} from '../../api/services';
import { QueueResponse } from '../../types';
import QueueQRModal from '../../components/owner/QueueQRModal';

const QueueManagementScreen = ({ navigation }: any) => {
  const [loading, setLoading] = useState(true);
  const [businessId, setBusinessId] = useState('');
  const [queues, setQueues] = useState<QueueResponse[]>([]);
  const [qrModalData, setQrModalData] = useState<{ queueId: string, queueName: string } | null>(null);

  const fetchQueues = async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const biz = await getMyBusiness();
      if (biz) {
        setBusinessId(biz.id);
        const data = await getOwnerQueues(biz.id);
        setQueues(data);
      }
    } catch (err) {
      console.error('Error fetching owner queues:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueues(true);
    
    const unsubscribe = navigation.addListener('focus', () => {
      fetchQueues(true);
    });
    return unsubscribe;
  }, [navigation]);

  const handleActivate = async (queueId: string) => {
    try {
      await activateQueue(queueId);
      fetchQueues();
      Alert.alert('Success', 'Queue activated successfully.');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to activate queue.');
    }
  };

  const handlePause = async (queueId: string) => {
    try {
      await pauseQueue(queueId);
      fetchQueues();
      Alert.alert('Success', 'Queue paused successfully.');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to pause queue.');
    }
  };

  const handleResume = async (queueId: string) => {
    try {
      await resumeQueue(queueId);
      fetchQueues();
      Alert.alert('Success', 'Queue resumed successfully.');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to resume queue.');
    }
  };

  const handleClose = async (queueId: string) => {
    try {
      await closeQueue(queueId);
      fetchQueues();
      Alert.alert('Success', 'Queue closed successfully.');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to close queue.');
    }
  };

  const handleDelete = (queueId: string, name: string) => {
    Alert.alert('Delete Queue', `Are you sure you want to permanently delete the queue "${name}"? This action cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteQueue(queueId);
            fetchQueues();
          } catch (err: any) {
            Alert.alert('Error', err.response?.data?.message || 'Failed to delete queue.');
          }
        }
      }
    ]);
  };

  const getStatusColor = (status: string) => {
    switch (status?.toUpperCase()) {
      case 'ACTIVE':
        return '#10b981';
      case 'PAUSED':
        return '#f59e0b';
      case 'CLOSED':
        return '#ef4444';
      default:
        return '#94a3b8';
    }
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
        <Text style={styles.headerTitle}>Queue Configuration</Text>
        <TouchableOpacity 
          style={styles.addBtn}
          onPress={() => navigation.navigate('CreateQueue')}
          activeOpacity={0.7}
        >
          <Plus size={20} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color="#7c3aed" size="large" />
          <Text style={styles.loadingText}>Fetching shop queues...</Text>
        </View>
      ) : queues.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconBg}>
            <ListOrdered size={36} color="#64748b" />
          </View>
          <Text style={styles.emptyTitle}>No Queues Configured</Text>
          <Text style={styles.emptyDesc}>
            Create your first queue list to begin serving customers.
          </Text>
          <TouchableOpacity 
            style={styles.emptyAddBtn}
            onPress={() => navigation.navigate('CreateQueue')}
          >
            <Text style={styles.emptyAddText}>Create a Queue</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
          {queues.map((item) => {
            const statusColor = getStatusColor(item.status);
            return (
              <View key={item.id} style={styles.queueCard}>
                <View style={styles.cardHeaderRow}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.queueName}>{item.name}</Text>
                    <View style={styles.badgeRow}>
                      <View style={[styles.statusBadge, { backgroundColor: statusColor + '15', borderColor: statusColor + '30' }]}>
                        <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
                        <Text style={[styles.statusText, { color: statusColor }]}>{item.status}</Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.headerActions}>
                    <TouchableOpacity 
                      style={[styles.headerActionBtn, styles.qrBtn]}
                      onPress={() => setQrModalData({ queueId: item.queueId, queueName: item.name })}
                    >
                      <QrCode size={14} color="#7c3aed" />
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.headerActionBtn}
                      onPress={() => navigation.navigate('EditQueue', { queueId: item.queueId })}
                    >
                      <Edit2 size={14} color="#94a3b8" />
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={[styles.headerActionBtn, styles.deleteBtn]}
                      onPress={() => handleDelete(item.queueId, item.name)}
                    >
                      <Trash2 size={14} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Queue basic stats */}
                <View style={styles.statsRow}>
                  <View style={styles.statBox}>
                    <Users size={14} color="#64748b" style={{ marginRight: 4 }} />
                    <Text style={styles.statText}>Waiting: <Text style={styles.statBoldVal}>{item.customersWaiting}</Text></Text>
                  </View>
                  <View style={styles.statBox}>
                    <Ticket size={14} color="#7c3aed" style={{ marginRight: 4 }} />
                    <Text style={styles.statText}>Serving: <Text style={styles.statBoldVal}>#{item.currentTokenNumber || 'None'}</Text></Text>
                  </View>
                </View>

                {/* Controls action strip */}
                <View style={styles.controlsStrip}>
                  {item.status === 'CLOSED' ? (
                    <TouchableOpacity 
                      style={[styles.controlBtn, styles.activateControlBtn]}
                      onPress={() => handleActivate(item.queueId)}
                    >
                      <PlayCircle size={14} color="#ffffff" style={{ marginRight: 6 }} />
                      <Text style={styles.controlBtnText}>Open Queue</Text>
                    </TouchableOpacity>
                  ) : (
                    <>
                      {item.status === 'ACTIVE' ? (
                        <TouchableOpacity 
                          style={[styles.controlBtn, styles.pauseControlBtn]}
                          onPress={() => handlePause(item.queueId)}
                        >
                          <Pause size={14} color="#ffffff" style={{ marginRight: 6 }} />
                          <Text style={styles.controlBtnText}>Pause</Text>
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity 
                          style={[styles.controlBtn, styles.activateControlBtn]}
                          onPress={() => handleResume(item.queueId)}
                        >
                          <Play size={14} color="#ffffff" style={{ marginRight: 6 }} />
                          <Text style={styles.controlBtnText}>Resume</Text>
                        </TouchableOpacity>
                      )}

                      <TouchableOpacity 
                        style={[styles.controlBtn, styles.closeControlBtn]}
                        onPress={() => handleClose(item.queueId)}
                      >
                        <Square size={12} color="#ffffff" style={{ marginRight: 6 }} />
                        <Text style={styles.controlBtnText}>Close Queue</Text>
                      </TouchableOpacity>
                    </>
                  )}

                  <TouchableOpacity 
                    style={[styles.controlBtn, styles.manageControlBtn]}
                    onPress={() => navigation.navigate('ActiveQueue', { queueId: item.queueId })}
                  >
                    <Text style={[styles.controlBtnText, { color: '#7c3aed' }]}>Manage Line</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}

      {/* QR Modal */}
      {qrModalData && (
        <QueueQRModal 
          visible={!!qrModalData}
          onClose={() => setQrModalData(null)}
          queueId={qrModalData.queueId}
          queueName={qrModalData.queueName}
        />
      )}
    </View>
  );
};

export default QueueManagementScreen;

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
  addBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#7c3aed',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7c3aed',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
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
    marginBottom: 24,
  },
  emptyAddBtn: {
    backgroundColor: '#7c3aed',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
  },
  emptyAddText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  scrollContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  queueCard: {
    backgroundColor: '#131929',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#1e293b',
    padding: 16,
    marginBottom: 14,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    paddingBottom: 12,
    marginBottom: 12,
  },
  queueName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  badgeRow: {
    flexDirection: 'row',
    marginTop: 6,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  headerActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#090d16',
    borderWidth: 1,
    borderColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrBtn: {
    backgroundColor: 'rgba(124, 58, 237, 0.05)',
    borderColor: 'rgba(124, 58, 237, 0.2)',
  },
  deleteBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.05)',
    borderColor: 'rgba(239, 68, 68, 0.1)',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
  },
  statBox: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statText: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '600',
  },
  statBoldVal: {
    color: '#ffffff',
    fontWeight: '800',
  },
  controlsStrip: {
    flexDirection: 'row',
    gap: 8,
  },
  controlBtn: {
    flex: 1,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  activateControlBtn: {
    backgroundColor: '#10b981',
  },
  pauseControlBtn: {
    backgroundColor: '#f59e0b',
  },
  closeControlBtn: {
    backgroundColor: '#ef4444',
  },
  manageControlBtn: {
    backgroundColor: 'rgba(124, 58, 237, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.2)',
  },
  controlBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
});
