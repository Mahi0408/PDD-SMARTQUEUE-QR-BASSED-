import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator, Alert, TextInput } from 'react-native';
import { ArrowLeft, Clock, Calendar, CheckCircle2, History, Trash2, Tag, Search } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getMyBusiness, getQueueHistory, clearQueueHistory } from '../../api/services';

const QueueHistoryScreen = ({ navigation }: any) => {
  const [loading, setLoading] = useState(true);
  const [businessId, setBusinessId] = useState('');
  const [historyItems, setHistoryItems] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchHistory = async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const biz = await getMyBusiness();
      if (biz) {
        setBusinessId(biz.id);
        const data = await getQueueHistory(biz.id);
        
        // Sort history by completionTime descending
        data.sort((a: any, b: any) => new Date(b.completionTime).getTime() - new Date(a.completionTime).getTime());
        setHistoryItems(data);
      }
    } catch (err) {
      console.error('Error fetching owner queue history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory(true);
  }, []);

  const handleClearHistory = () => {
    Alert.alert('Clear History', 'Are you sure you want to permanently clear all completed logs for this shop?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear All',
        style: 'destructive',
        onPress: async () => {
          try {
            await clearQueueHistory(businessId);
            setHistoryItems([]);
            Alert.alert('Success', 'History logs cleared.');
          } catch (err: any) {
            Alert.alert('Error', err.response?.data?.message || 'Failed to clear history logs.');
          }
        }
      }
    ]);
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' ' + 
             date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: true });
    } catch (e) {
      return dateString;
    }
  };

  const getDurationString = (joinedStr: string, completedStr: string) => {
    try {
      const start = new Date(joinedStr);
      const end = new Date(completedStr);
      const diffMs = end.getTime() - start.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return '< 1 min';
      return `${diffMins} mins`;
    } catch (e) {
      return 'N/A';
    }
  };

  const filteredHistory = historyItems.filter((item) => {
    const q = searchQuery.toLowerCase();
    const customer = (item.customerName || '').toLowerCase();
    const queue = (item.queueName || '').toLowerCase();
    const token = String(item.tokenNumber);
    return customer.includes(q) || queue.includes(q) || token.includes(q);
  });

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
        <Text style={styles.headerTitle}>Queue Log History</Text>
        {historyItems.length > 0 ? (
          <TouchableOpacity 
            style={styles.clearBtn}
            onPress={handleClearHistory}
            activeOpacity={0.7}
          >
            <Trash2 size={18} color="#f87171" />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 42 }} /> // Spacer
        )}
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputWrapper}>
          <Search size={18} color="#64748b" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name, queue, token..."
            placeholderTextColor="#64748b"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color="#7c3aed" size="large" />
          <Text style={styles.loadingText}>Fetching completed logs...</Text>
        </View>
      ) : filteredHistory.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconBg}>
            <History size={36} color="#64748b" />
          </View>
          <Text style={styles.emptyTitle}>{searchQuery ? 'No Results Found' : 'No Logs Available'}</Text>
          <Text style={styles.emptyDesc}>
            {searchQuery ? 'Try adjusting your search terms.' : 'Completed queue sessions will show up here.'}
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
          {filteredHistory.map((item) => (
            <View key={item.id} style={styles.historyCard}>
              <View style={styles.cardTop}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={styles.customerName}>{item.customerName || 'Walk-In Customer'}</Text>
                  <Text style={styles.queueName}>{item.queueName}</Text>
                </View>
                <View style={styles.statusBadge}>
                  <CheckCircle2 size={12} color="#10b981" />
                  <Text style={styles.statusText}>{item.status || 'COMPLETED'}</Text>
                </View>
              </View>

              <View style={styles.tokenBox}>
                <Tag size={12} color="#64748b" style={{ marginRight: 6 }} />
                <Text style={styles.tokenLabel}>Token Number: </Text>
                <Text style={styles.tokenText}>#{item.tokenNumber}</Text>
              </View>

              <View style={styles.metaGrid}>
                <View style={styles.metaRow}>
                  <Calendar size={12} color="#475569" style={{ marginRight: 6 }} />
                  <Text style={styles.metaText}>Joined: {formatDate(item.joinedTime)}</Text>
                </View>
                <View style={styles.metaRow}>
                  <Clock size={12} color="#475569" style={{ marginRight: 6 }} />
                  <Text style={styles.metaText}>Service Duration: {getDurationString(item.joinedTime, item.completionTime)}</Text>
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
};

export default QueueHistoryScreen;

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
  clearBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(239, 68, 68, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 10,
  },
  searchInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#131929',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: '#ffffff',
    fontSize: 14,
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
  queueName: {
    color: '#7c3aed',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 4,
  },
  statusText: {
    color: '#10b981',
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  tokenBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  tokenLabel: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '500',
  },
  tokenText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  metaGrid: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    gap: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    color: '#475569',
    fontSize: 11,
    fontWeight: '600',
  },
});
