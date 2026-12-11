import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TouchableOpacity, 
  ActivityIndicator, FlatList, Alert, Modal, Image, Share, Dimensions
} from 'react-native';
import { 
  Users, ListOrdered, UserCheck, Clock, AlertTriangle, RotateCcw, 
  Settings, LogOut, Plus, QrCode, ClipboardList, RefreshCw, CheckCircle2,
  BellRing, ArrowRightCircle, SkipForward, Store, Menu, X, ChevronRight,
  BarChart3, UserCog, Bell
} from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import apiClient from '../../api/client';
import { 
  getMyBusiness, getOwnerDashboardStats, getOwnerQueues, 
  getActiveQueueDetails, callNextToken, completeToken, skipToken, 
  moveTokenToRecovery, recallToken 
} from '../../api/services';
import { BusinessResponse, QueueResponse, TokenResponse } from '../../types';

const { width } = Dimensions.get('window');

const OwnerDashboard = ({ navigation }: any) => {
  const [user, setUser] = useState<any>(null);
  const [business, setBusiness] = useState<BusinessResponse | null>(null);
  const [stats, setStats] = useState<any>({
    activeQueuesCount: 0,
    customersWaiting: 0,
    completedToday: 0,
    averageWaitingTime: 0,
    lateArrivals: 0,
    recoveryQueueCount: 0
  });
  const [queues, setQueues] = useState<QueueResponse[]>([]);
  const [selectedQueueId, setSelectedQueueId] = useState<string | null>(null);
  const [waitingTokens, setWaitingTokens] = useState<TokenResponse[]>([]);
  const [currentServing, setCurrentServing] = useState<TokenResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showQrModal, setShowQrModal] = useState(false);
  const [qrBase64, setQrBase64] = useState<string | null>(null);
  const [loadingQr, setLoadingQr] = useState(false);
  const [showSideDrawer, setShowSideDrawer] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const fetchDashboardData = async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const token = await SecureStore.getItemAsync('ownerToken');
      const userStr = await AsyncStorage.getItem('ownerUser');
      if (!token || !userStr) {
        navigation.reset({ index: 0, routes: [{ name: 'RoleSelection' }] });
        return;
      }

      const u = JSON.parse(userStr);
      setUser(u);

      // Get business profile
      const biz = await getMyBusiness();
      setBusiness(biz);

      if (biz) {
        // Get stats & queues
        const [dashboardStats, bizQueues] = await Promise.all([
          getOwnerDashboardStats(biz.id),
          getOwnerQueues(biz.id)
        ]);
        setStats(dashboardStats);
        setQueues(bizQueues);

        // Update selected queue ID if none is set
        if (bizQueues.length > 0 && !selectedQueueId) {
          const activeQ = bizQueues.find(q => q.status === 'ACTIVE') || bizQueues[0];
          setSelectedQueueId(activeQ.queueId);
        }
      }
    } catch (err: any) {
      // If token expired or unauthorized, clear session and redirect without noisy terminal warning
      if (err?.response?.status === 401 || err?.response?.status === 403) {
        await SecureStore.deleteItemAsync('ownerToken');
        await AsyncStorage.removeItem('ownerUser');
        navigation.reset({ index: 0, routes: [{ name: 'RoleSelection' }] });
        return;
      }
      console.warn('Could not load owner dashboard data:', err?.message || err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSelectedQueueDetails = async () => {
    if (!selectedQueueId) return;
    try {
      const details = await getActiveQueueDetails(selectedQueueId);
      setWaitingTokens(details.customers.filter(c => c.status === 'WAITING' || c.status === 'HOLD'));
      setCurrentServing(details.currentServingToken);
    } catch (err) {
      console.warn('Could not load queue details:', err);
    }
  };

  useEffect(() => {
    fetchDashboardData(true);

    const unsubscribe = navigation.addListener('focus', () => {
      fetchDashboardData(true);
    });
    return unsubscribe;
  }, [navigation]);

  useEffect(() => {
    fetchSelectedQueueDetails();

    // Auto-polling: Refresh active list and stats every 5 seconds
    const intervalId = setInterval(() => {
      fetchDashboardData(false);
      fetchSelectedQueueDetails();
    }, 5000);

    return () => clearInterval(intervalId);
  }, [selectedQueueId]);

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await SecureStore.deleteItemAsync('ownerToken');
          await AsyncStorage.removeItem('ownerUser');
          navigation.reset({
            index: 0,
            routes: [{ name: 'RoleSelection' }],
          });
        }
      }
    ]);
  };

  const navigateToQueueManagement = () => {
    try {
      if (typeof (navigation as any).jumpTo === 'function') {
        (navigation as any).jumpTo('QueueManagement');
      } else {
        navigation.navigate('QueueManagement');
      }
    } catch {
      navigation.navigate('OwnerApp', { screen: 'QueueManagement' });
    }
  };

  // Helper to refresh all dashboard data immediately after an action
  const refreshAll = async () => {
    await Promise.all([fetchSelectedQueueDetails(), fetchDashboardData(false)]);
    setRefreshTick(t => t + 1);
  };

  // Actions for queue management
  const handleCallNext = async () => {
    if (!selectedQueueId) return;
    try {
      await callNextToken(selectedQueueId);
      await refreshAll();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to call next token');
    }
  };

  const handleComplete = async (tokenId: string) => {
    try {
      await completeToken(tokenId);
      await refreshAll();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to complete token');
    }
  };

  const handleSkip = async (tokenId: string) => {
    try {
      await skipToken(tokenId);
      await refreshAll();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to skip token');
    }
  };

  const handleMoveToRecovery = async (tokenId: string) => {
    try {
      await moveTokenToRecovery(tokenId);
      await refreshAll();
      Alert.alert('Success', 'Token moved to recovery queue.');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to move to recovery');
    }
  };

  const handleRecall = async (tokenId: string) => {
    try {
      await recallToken(tokenId);
      Alert.alert('Notified', 'Customer has been notified via email!');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to notify customer');
    }
  };

  const handleShareQr = async () => {
    if (!business) return;
    try {
      const shareUrl = `${apiClient.defaults.baseURL}/q/${business.id}`;
      await Share.share({
        message: `Join our queue at ${business.businessName}: ${shareUrl}`,
      });
    } catch (e) {
      console.error(e);
    }
  };

  const statCards = [
    { title: 'Waiting', value: stats.customersWaiting, icon: <Users size={18} color="#ffffff" />, color: '#3b82f6' },
    { title: 'Active Queues', value: stats.activeQueuesCount, icon: <ListOrdered size={18} color="#ffffff" />, color: '#6366f1' },
    { title: 'Done Today', value: stats.completedToday, icon: <UserCheck size={18} color="#ffffff" />, color: '#10b981' },
    { title: 'Avg Wait (m)', value: stats.averageWaitingTime, icon: <Clock size={18} color="#ffffff" />, color: '#8b5cf6' },
    { title: 'Late Arrivals', value: stats.lateArrivals, icon: <AlertTriangle size={18} color="#ffffff" />, color: '#f59e0b' },
    { title: 'In Recovery', value: stats.recoveryQueueCount, icon: <RotateCcw size={18} color="#ffffff" />, color: '#ef4444' },
  ];

  return (
    <View style={styles.container}>
      {/* Header bar */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.menuBtn} 
          onPress={() => setShowSideDrawer(true)}
          activeOpacity={0.7}
        >
          <Menu size={24} color="#ffffff" />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.welcome}>Welcome back, Owner</Text>
          <Text style={styles.bizNameText} numberOfLines={1}>{business?.businessName || 'Business Owner'}</Text>
        </View>
        <TouchableOpacity 
          style={styles.logoutBtn} 
          onPress={handleLogout}
        >
          <LogOut size={20} color="#f87171" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color="#7c3aed" size="large" />
          <Text style={styles.loadingText}>Syncing store dashboards...</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
          
          {!business ? (
            <View style={styles.registerShopCard}>
              <Store size={36} color="#7c3aed" style={{ marginBottom: 12 }} />
              <Text style={styles.registerTitle}>Register your Business</Text>
              <Text style={styles.registerDesc}>You must set up your business profile before managing queues.</Text>
              <TouchableOpacity 
                style={styles.registerBtn}
                onPress={() => navigation.navigate('BusinessProfile')}
              >
                <Text style={styles.registerBtnText}>Set Up Shop Details</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {/* Overview grid */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Overview</Text>
                <View style={styles.statsGrid}>
                  {statCards.map((card, idx) => (
                    <View key={idx} style={styles.statCard}>
                      <View style={[styles.statIconBg, { backgroundColor: card.color }]}>
                        {card.icon}
                      </View>
                      <Text style={styles.statVal}>{card.value}</Text>
                      <Text style={styles.statTitle}>{card.title}</Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* Quick Actions Panel */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Quick Actions</Text>
                <View style={styles.actionsGrid}>
                  <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('BusinessProfile')}>
                    <Settings size={20} color="#a78bfa" />
                    <Text style={styles.actionText}>Manage Shop</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('CreateQueue')}>
                    <Plus size={20} color="#22c55e" />
                    <Text style={styles.actionText}>Create Queue</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('RecoveryQueue')}>
                    <RotateCcw size={20} color="#f87171" />
                    <Text style={styles.actionText}>Recovery</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.actionBtn} onPress={navigateToQueueManagement}>
                    <ClipboardList size={20} color="#3b82f6" />
                    <Text style={styles.actionText}>Queues List</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Live Queues Status details */}
              <View style={styles.liveSection}>
                <View style={styles.liveHeader}>
                  <Text style={styles.liveTitle}>Live Queue Status</Text>
                  <View style={styles.liveIndicator}>
                    <View style={styles.greenPulse} />
                    <Text style={styles.liveText}>Live</Text>
                  </View>
                </View>

                {/* Queue selector */}
                {queues.length === 0 ? (
                  <View style={styles.emptyQueues}>
                    <Text style={styles.emptyQueuesText}>No queues defined. Create one to begin.</Text>
                  </View>
                ) : (
                  <>
                    <View style={styles.queueSelectorRow}>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
                        {queues.map(q => (
                          <TouchableOpacity
                            key={q.id}
                            style={[
                              styles.queueTab,
                              selectedQueueId === q.queueId && styles.queueSelectedTab
                            ]}
                            onPress={() => setSelectedQueueId(q.queueId)}
                          >
                            <Text style={[
                              styles.queueTabText,
                              selectedQueueId === q.queueId && styles.queueSelectedTabText
                            ]}>
                              {q.name}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>

                    {/* Active Queue Details details */}
                    <View style={styles.activeContainer}>
                      
                      {/* CALL NEXT Primary banner */}
                      <TouchableOpacity 
                        style={styles.callNextBanner}
                        activeOpacity={0.8}
                        onPress={handleCallNext}
                      >
                        <Plus size={24} color="#ffffff" style={{ marginRight: 10 }} />
                        <Text style={styles.callNextText}>CALL NEXT CUSTOMER</Text>
                      </TouchableOpacity>

                      {/* Serving Panel */}
                      {currentServing ? (
                        <View style={styles.servingBanner}>
                          <View style={styles.servingInfo}>
                            <Text style={styles.servingLabel}>NOW SERVING</Text>
                            <Text style={styles.servingNum}>{currentServing.displayTokenNumber}</Text>
                            <Text style={styles.servingName} numberOfLines={1}>{currentServing.customerName}</Text>
                          </View>
                          <View style={styles.servingActions}>
                            <TouchableOpacity style={styles.servingBtn} onPress={() => handleRecall(currentServing.tokenId)}>
                              <BellRing size={16} color="#7c3aed" />
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.servingBtn, styles.doneBtn]} onPress={() => handleComplete(currentServing.tokenId)}>
                              <CheckCircle2 size={16} color="#ffffff" />
                            </TouchableOpacity>
                          </View>
                        </View>
                      ) : (
                        <View style={styles.noServingBox}>
                          <Text style={styles.noServingText}>No active customer is currently being served.</Text>
                        </View>
                      )}

                      {/* Waiting list */}
                      <Text style={styles.waitingHeader}>Waiting in Line ({waitingTokens.length})</Text>
                      {waitingTokens.length === 0 ? (
                        <View style={styles.emptyLine}>
                          <Text style={styles.emptyLineText}>No customers waiting in line.</Text>
                        </View>
                      ) : (
                        waitingTokens.map(token => (
                          <View key={token.tokenId} style={styles.tokenRow}>
                            <View style={styles.tokenLeft}>
                              <View style={styles.tokenBadge}>
                                <Text style={styles.tokenBadgeText}>{token.displayTokenNumber}</Text>
                              </View>
                              <Text style={styles.tokenName} numberOfLines={1}>{token.customerName}</Text>
                            </View>
                            <View style={styles.tokenActions}>
                              <TouchableOpacity style={styles.tokenActionBtn} onPress={() => handleComplete(token.tokenId)}>
                                <CheckCircle2 size={14} color="#10b981" />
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

                    </View>
                  </>
                )}
              </View>
            </>
          )}

        </ScrollView>
      )}

      {/* Custom Slide-Out Side Panel Modal */}
      <Modal
        visible={showSideDrawer}
        transparent={true}
        animationType="none"
        onRequestClose={() => setShowSideDrawer(false)}
      >
        <View style={styles.drawerOverlayContainer}>
          {/* Semi-transparent backdrop overlay */}
          <TouchableOpacity 
            style={styles.drawerBackdrop} 
            activeOpacity={1} 
            onPress={() => setShowSideDrawer(false)}
          />
          
          {/* Left-sliding drawer contents container */}
          <View style={styles.drawerPanel}>
            <View style={styles.drawerHeader}>
              <View style={styles.drawerHeaderIconBg}>
                <Store size={28} color="#7c3aed" />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.drawerShopName} numberOfLines={1}>
                  {business?.businessName || 'SmartQueue Shop'}
                </Text>
                <Text style={styles.drawerShopCategory} numberOfLines={1}>
                  {business?.businessCategory || 'Store Owner'}
                </Text>
              </View>
              <TouchableOpacity 
                style={styles.drawerCloseBtn} 
                onPress={() => setShowSideDrawer(false)}
              >
                <X size={20} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.drawerList} showsVerticalScrollIndicator={false}>
              <TouchableOpacity 
                style={styles.drawerItem} 
                onPress={() => { setShowSideDrawer(false); }}
              >
                <Store size={18} color="#6366f1" style={{ marginRight: 12 }} />
                <Text style={styles.drawerItemText}>Dashboard Overview</Text>
                <ChevronRight size={14} color="#64748b" style={{ marginLeft: 'auto' }} />
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.drawerItem} 
                onPress={() => {
                  setShowSideDrawer(false);
                  if (selectedQueueId) {
                    navigation.navigate('ActiveQueue', { queueId: selectedQueueId });
                  } else {
                    Alert.alert('No queue available', 'Please select or create an active queue first.');
                  }
                }}
              >
                <Users size={18} color="#10b981" style={{ marginRight: 12 }} />
                <Text style={styles.drawerItemText}>Manage Active Line</Text>
                <ChevronRight size={14} color="#64748b" style={{ marginLeft: 'auto' }} />
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.drawerItem} 
                onPress={() => { setShowSideDrawer(false); navigation.navigate('CreateQueue'); }}
              >
                <Plus size={18} color="#f59e0b" style={{ marginRight: 12 }} />
                <Text style={styles.drawerItemText}>Create New Queue</Text>
                <ChevronRight size={14} color="#64748b" style={{ marginLeft: 'auto' }} />
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.drawerItem} 
                onPress={() => { setShowSideDrawer(false); navigateToQueueManagement(); }}
              >
                <ClipboardList size={18} color="#3b82f6" style={{ marginRight: 12 }} />
                <Text style={styles.drawerItemText}>Configure Queues List</Text>
                <ChevronRight size={14} color="#64748b" style={{ marginLeft: 'auto' }} />
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.drawerItem} 
                onPress={() => { setShowSideDrawer(false); navigation.navigate('QueueAnalytics'); }}
              >
                <BarChart3 size={18} color="#8b5cf6" style={{ marginRight: 12 }} />
                <Text style={styles.drawerItemText}>Queue Analytics</Text>
                <ChevronRight size={14} color="#64748b" style={{ marginLeft: 'auto' }} />
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.drawerItem} 
                onPress={() => { setShowSideDrawer(false); navigation.navigate('RecoveryQueue'); }}
              >
                <RotateCcw size={18} color="#ef4444" style={{ marginRight: 12 }} />
                <Text style={styles.drawerItemText}>Recovery Line (Hold)</Text>
                <ChevronRight size={14} color="#64748b" style={{ marginLeft: 'auto' }} />
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.drawerItem} 
                onPress={() => { setShowSideDrawer(false); navigation.navigate('BusinessProfile'); }}
              >
                <Settings size={18} color="#a78bfa" style={{ marginRight: 12 }} />
                <Text style={styles.drawerItemText}>Shop Settings</Text>
                <ChevronRight size={14} color="#64748b" style={{ marginLeft: 'auto' }} />
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.drawerItem} 
                onPress={() => { setShowSideDrawer(false); navigation.navigate('ProfileSettings'); }}
              >
                <UserCog size={18} color="#10b981" style={{ marginRight: 12 }} />
                <Text style={styles.drawerItemText}>Owner Profile Settings</Text>
                <ChevronRight size={14} color="#64748b" style={{ marginLeft: 'auto' }} />
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.drawerItem} 
                onPress={() => { setShowSideDrawer(false); navigation.navigate('Notifications'); }}
              >
                <Bell size={18} color="#f59e0b" style={{ marginRight: 12 }} />
                <Text style={styles.drawerItemText}>Notifications</Text>
                <ChevronRight size={14} color="#64748b" style={{ marginLeft: 'auto' }} />
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.drawerItem} 
                onPress={() => { setShowSideDrawer(false); navigation.navigate('QueueHistory'); }}
              >
                <ListOrdered size={18} color="#94a3b8" style={{ marginRight: 12 }} />
                <Text style={styles.drawerItemText}>Completed Queue Logs</Text>
                <ChevronRight size={14} color="#64748b" style={{ marginLeft: 'auto' }} />
              </TouchableOpacity>
            </ScrollView>

            <TouchableOpacity 
              style={styles.drawerFooter} 
              onPress={() => { setShowSideDrawer(false); handleLogout(); }}
            >
              <LogOut size={18} color="#f87171" style={{ marginRight: 12 }} />
              <Text style={styles.drawerFooterText}>Sign Out Account</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default OwnerDashboard;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090d16',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderColor: '#131929',
  },
  welcome: {
    color: '#64748b',
    fontSize: 13,
    fontWeight: '500',
  },
  bizNameText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 2,
  },
  logoutBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(239, 68, 68, 0.05)',
    borderColor: 'rgba(239, 68, 68, 0.1)',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
  scrollContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  registerShopCard: {
    backgroundColor: '#131929',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#1e293b',
    padding: 30,
    alignItems: 'center',
    marginTop: 40,
  },
  registerTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  registerDesc: {
    color: '#64748b',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  registerBtn: {
    marginTop: 20,
    backgroundColor: '#7c3aed',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
  },
  registerBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    width: (width - 64) / 3,
    backgroundColor: '#131929',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
    padding: 12,
    alignItems: 'center',
  },
  statIconBg: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statVal: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  statTitle: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'center',
  },
  actionsGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    height: 80,
    backgroundColor: '#131929',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  actionText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '700',
  },
  liveSection: {
    marginTop: 10,
  },
  liveHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  liveTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(34, 197, 94, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  greenPulse: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#22c55e',
    marginRight: 6,
  },
  liveText: {
    color: '#22c55e',
    fontSize: 11,
    fontWeight: '800',
  },
  emptyQueues: {
    backgroundColor: '#131929',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
    padding: 30,
    alignItems: 'center',
  },
  emptyQueuesText: {
    color: '#64748b',
    fontSize: 13,
  },
  queueSelectorRow: {
    marginBottom: 16,
  },
  tabsScroll: {
    gap: 8,
  },
  queueTab: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#131929',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  queueSelectedTab: {
    backgroundColor: '#7c3aed',
    borderColor: '#7c3aed',
  },
  queueTabText: {
    color: '#64748b',
    fontSize: 13,
    fontWeight: '700',
  },
  queueSelectedTabText: {
    color: '#ffffff',
  },
  activeContainer: {
    backgroundColor: '#131929',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#1e293b',
    padding: 18,
  },
  callNextBanner: {
    backgroundColor: '#7c3aed',
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    marginBottom: 16,
    shadowColor: '#7c3aed',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 3,
  },
  callNextText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  servingBanner: {
    backgroundColor: 'rgba(34, 197, 94, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.15)',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  servingInfo: {
    flex: 1,
  },
  servingLabel: {
    color: '#22c55e',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  servingNum: {
    color: '#ffffff',
    fontSize: 32,
    fontWeight: '900',
    marginTop: 4,
  },
  servingName: {
    color: '#94a3b8',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 2,
  },
  servingActions: {
    flexDirection: 'row',
    gap: 8,
  },
  servingBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#090d16',
    borderWidth: 1,
    borderColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtn: {
    backgroundColor: '#22c55e',
    borderColor: '#22c55e',
  },
  noServingBox: {
    backgroundColor: '#090d16',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  noServingText: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '600',
  },
  waitingHeader: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 12,
  },
  emptyLine: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  emptyLineText: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '500',
  },
  tokenRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#090d16',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 14,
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
    backgroundColor: '#131929',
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
  tokenActions: {
    flexDirection: 'row',
    gap: 6,
  },
  tokenActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#131929',
    borderWidth: 1,
    borderColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#131929',
    borderColor: '#1e293b',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerOverlayContainer: {
    flex: 1,
    flexDirection: 'row',
  },
  drawerBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  drawerPanel: {
    width: '80%',
    height: '100%',
    backgroundColor: '#090d16',
    borderRightWidth: 1,
    borderColor: '#1e293b',
    paddingTop: 60,
    paddingBottom: 30,
    paddingHorizontal: 20,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderColor: '#131929',
  },
  drawerHeaderIconBg: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: 'rgba(124, 58, 237, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerShopName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  drawerShopCategory: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  drawerCloseBtn: {
    padding: 6,
  },
  drawerList: {
    paddingVertical: 20,
    gap: 6,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'transparent',
  },
  drawerItemText: {
    color: '#94a3b8',
    fontSize: 14,
    fontWeight: '700',
  },
  drawerFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(239, 68, 68, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.1)',
    marginTop: 'auto',
  },
  drawerFooterText: {
    color: '#f87171',
    fontSize: 14,
    fontWeight: '700',
  },
});
