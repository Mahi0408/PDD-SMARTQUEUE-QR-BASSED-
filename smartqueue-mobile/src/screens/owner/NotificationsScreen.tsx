import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { ArrowLeft, Bell, Check, Clock, UserPlus, AlertTriangle } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getOwnerNotifications, markNotificationAsRead } from '../../api/services';

const NotificationsScreen = ({ navigation }: any) => {
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [ownerId, setOwnerId] = useState<string | null>(null);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const userStr = await AsyncStorage.getItem('ownerUser');
      if (userStr) {
        const u = JSON.parse(userStr);
        setOwnerId(u.userId);
        const data = await getOwnerNotifications(u.userId);
        setNotifications(data);
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkAsRead = async (id: string) => {
    try {
      await markNotificationAsRead(id);
      setNotifications(prev => 
        prev.map(n => n.id === id ? { ...n, isRead: true } : n)
      );
    } catch (err) {
      console.error('Failed to mark as read', err);
    }
  };

  const getIcon = (type: string) => {
    switch(type) {
      case 'CUSTOMER_JOINED': return <UserPlus size={20} color="#3b82f6" />;
      case 'RECOVERY': return <Clock size={20} color="#f59e0b" />;
      case 'WALK_IN_ADDED': return <UserPlus size={20} color="#8b5cf6" />;
      case 'QUEUE_FULL': return <AlertTriangle size={20} color="#ef4444" />;
      default: return <Bell size={20} color="#94a3b8" />;
    }
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.goBack()}>
          <ArrowLeft size={20} color="#94a3b8" />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={styles.headerTitle}>Notifications</Text>
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadCount} New</Text>
              </View>
            )}
          </View>
          <Text style={styles.headerSubtitle}>Alerts and system updates</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator color="#7c3aed" size="large" />
        </View>
      ) : notifications.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Bell size={48} color="#1e293b" style={{ marginBottom: 16 }} />
          <Text style={styles.emptyTitle}>No Notifications</Text>
          <Text style={styles.emptySubtitle}>You're all caught up!</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {notifications.map((notification) => (
            <View 
              key={notification.id} 
              style={[
                styles.notificationCard, 
                !notification.isRead && styles.unreadCard
              ]}
            >
              <View style={[
                styles.iconContainer, 
                !notification.isRead ? styles.unreadIconBg : styles.readIconBg
              ]}>
                {getIcon(notification.type)}
              </View>
              
              <View style={styles.contentContainer}>
                <View style={styles.titleRow}>
                  <Text style={[styles.title, !notification.isRead && styles.unreadTitle]}>
                    {notification.title}
                  </Text>
                  <Text style={styles.timeText}>{notification.createdAt}</Text>
                </View>
                <Text style={styles.messageText}>{notification.message}</Text>
                
                {!notification.isRead && (
                  <TouchableOpacity 
                    style={styles.markReadBtn} 
                    onPress={() => handleMarkAsRead(notification.id)}
                  >
                    <Check size={14} color="#3b82f6" />
                    <Text style={styles.markReadText}>Mark as read</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
};

export default NotificationsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090d16',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderColor: '#131929',
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#131929',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '800',
  },
  badge: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    marginLeft: 8,
  },
  badgeText: {
    color: '#ef4444',
    fontSize: 10,
    fontWeight: '700',
  },
  headerSubtitle: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
  },
  emptySubtitle: {
    color: '#64748b',
    fontSize: 14,
    marginTop: 4,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  notificationCard: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#090d16',
    borderBottomWidth: 1,
    borderColor: '#131929',
  },
  unreadCard: {
    backgroundColor: '#131929',
    borderRadius: 12,
    borderBottomWidth: 0,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  unreadIconBg: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
  },
  readIconBg: {
    backgroundColor: '#131929',
  },
  contentContainer: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  title: {
    color: '#94a3b8',
    fontSize: 15,
    fontWeight: '600',
  },
  unreadTitle: {
    color: '#ffffff',
    fontWeight: '700',
  },
  timeText: {
    color: '#64748b',
    fontSize: 11,
  },
  messageText: {
    color: '#94a3b8',
    fontSize: 13,
    lineHeight: 18,
  },
  markReadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    alignSelf: 'flex-start',
  },
  markReadText: {
    color: '#3b82f6',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  }
});
