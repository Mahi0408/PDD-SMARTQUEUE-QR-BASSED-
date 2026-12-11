import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator, Platform } from 'react-native';
import { ArrowLeft, Clock, Calendar, CheckCircle2, XCircle, AlertCircle, HelpCircle, History } from 'lucide-react-native';
import apiClient from '../../api/client';

const CustomerHistoryScreen = ({ navigation }: any) => {
  const [loading, setLoading] = useState(true);
  const [historyItems, setHistoryItems] = useState<any[]>([]);

  const fetchHistory = async () => {
    try {
      const response = await apiClient.get('/api/v1/customer/tokens/history');
      const items = response.data || [];
      // Sort: Completed time descending
      items.sort((a: any, b: any) => new Date(b.completionTime).getTime() - new Date(a.completionTime).getTime());
      setHistoryItems(items);
    } catch (err) {
      console.error('Error fetching customer history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
    const unsubscribe = navigation.addListener('focus', () => {
      fetchHistory();
    });
    return unsubscribe;
  }, [navigation]);

  const getStatusStyles = (status: string) => {
    switch (status?.toUpperCase()) {
      case 'COMPLETED':
        return { bg: 'rgba(34, 197, 94, 0.1)', text: '#22c55e', border: 'rgba(34, 197, 94, 0.2)', icon: <CheckCircle2 size={14} color="#22c55e" /> };
      case 'CANCELLED':
      case 'EXITED':
      case 'CANCELLED_FROM_RECOVERY':
        return { bg: 'rgba(239, 68, 68, 0.1)', text: '#f87171', border: 'rgba(239, 68, 68, 0.2)', icon: <XCircle size={14} color="#f87171" /> };
      case 'SKIPPED':
        return { bg: 'rgba(245, 158, 11, 0.1)', text: '#f59e0b', border: 'rgba(245, 158, 11, 0.2)', icon: <AlertCircle size={14} color="#f59e0b" /> };
      default:
        return { bg: 'rgba(100, 116, 139, 0.1)', text: '#94a3b8', border: 'rgba(100, 116, 139, 0.2)', icon: <HelpCircle size={14} color="#94a3b8" /> };
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return dateString;
      return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' ' + 
             date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: true });
    } catch (e) {
      return dateString;
    }
  };

  const formatRelativeTime = (dateString: string) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return '';
      const diffMs = Date.now() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffMins < 1) return 'just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      return `${diffDays}d ago`;
    } catch (e) {
      return '';
    }
  };

  return (
    <View style={styles.container}>
      {/* Header bar */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color="#94a3b8" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Queue History</Text>
        <View style={{ width: 42 }} />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color="#3b82f6" size="large" />
          <Text style={styles.loadingText}>Fetching history log...</Text>
        </View>
      ) : historyItems.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconBg}>
            <History size={36} color="#64748b" />
          </View>
          <Text style={styles.emptyTitle}>No History Yet</Text>
          <Text style={styles.emptyDesc}>
            Any queues you join will appear here once they are completed, skipped, or exited.
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
          {historyItems.map((item) => {
            const stylesBadge = getStatusStyles(item.status);
            return (
              <View key={item.id} style={styles.historyCard}>
                <View style={styles.historyTop}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.bizName}>{item.businessName || 'Unknown Shop'}</Text>
                    <Text style={styles.queueName}>{item.queueName}</Text>
                  </View>
                  <View style={[
                    styles.statusBadge,
                    { backgroundColor: stylesBadge.bg, borderColor: stylesBadge.border }
                  ]}>
                    {stylesBadge.icon}
                    <Text style={[styles.statusText, { color: stylesBadge.text }]}>
                      {item.status?.replace(/_/g, ' ')}
                    </Text>
                  </View>
                </View>

                <View style={styles.tokenNumberBox}>
                  <Text style={styles.tokenLabel}>Token Number</Text>
                  <View style={styles.tokenBadge}>
                    <Text style={styles.tokenBadgeText}>#{item.tokenNumber}</Text>
                  </View>
                </View>

                <View style={styles.metaRow}>
                  <View style={styles.metaCol}>
                    <Calendar size={12} color="#475569" style={{ marginRight: 6 }} />
                    <Text style={styles.metaText}>{formatDate(item.joinedTime)}</Text>
                  </View>
                  <View style={[styles.metaCol, { justifyContent: 'flex-end' }]}>
                    <Clock size={12} color="#475569" style={{ marginRight: 6 }} />
                    <Text style={styles.metaText}>{formatRelativeTime(item.completionTime)}</Text>
                  </View>
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
};

export default CustomerHistoryScreen;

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
  historyCard: {
    backgroundColor: '#131929',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1e293b',
    padding: 20,
    marginBottom: 14,
  },
  historyTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  bizName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  queueName: {
    color: '#3b82f6',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  tokenNumberBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 48,
    marginBottom: 14,
  },
  tokenLabel: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '600',
  },
  tokenBadge: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  tokenBadgeText: {
    color: '#3b82f6',
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  metaCol: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    color: '#475569',
    fontSize: 11,
    fontWeight: '600',
  },
});
