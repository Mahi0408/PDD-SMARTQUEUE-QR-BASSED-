import React, { useState } from 'react';
import { 
  StyleSheet, Text, View, Modal, TouchableOpacity, 
  Dimensions, ActivityIndicator
} from 'react-native';
import { X, Copy, Check } from 'lucide-react-native';
import QRCode from 'react-native-qrcode-svg';
import * as Clipboard from 'expo-clipboard';

interface QueueQRModalProps {
  visible: boolean;
  onClose: () => void;
  queueId: string;
  queueName: string;
}

const QueueQRModal: React.FC<QueueQRModalProps> = ({ visible, onClose, queueId, queueName }) => {
  const [copied, setCopied] = useState(false);

  // You would typically get this from your env or constants.
  // Using a placeholder or the expo public API URL for testing
  const backendBaseUrl = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8080';
  // Adjust to frontend link if you have a web frontend. For now, use the queueId as the content.
  const joinLink = `smartqueue://join-queue?queueId=${queueId}`; 

  const copyLink = async () => {
    await Clipboard.setStringAsync(joinLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTitleContainer}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {queueName}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color="#94a3b8" />
            </TouchableOpacity>
          </View>

          {/* Body */}
          <View style={styles.body}>
            <Text style={styles.instructionText}>
              Scan to join this queue remotely.
            </Text>

            <View style={styles.qrContainer}>
              <QRCode
                value={joinLink}
                size={200}
                backgroundColor="white"
                color="black"
              />
            </View>

            <View style={styles.linkContainer}>
              <Text style={styles.linkText} numberOfLines={1}>
                {joinLink}
              </Text>
              <TouchableOpacity 
                style={styles.copyBtn} 
                onPress={copyLink}
              >
                {copied ? (
                  <Check size={16} color="#7c3aed" />
                ) : (
                  <Copy size={16} color="#7c3aed" />
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default QueueQRModal;

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  modalContent: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#131929',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#1e293b',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#090d16',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  headerTitleContainer: {
    flex: 1,
    marginRight: 16,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  closeBtn: {
    padding: 4,
  },
  body: {
    padding: 24,
    alignItems: 'center',
  },
  instructionText: {
    color: '#94a3b8',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
  },
  qrContainer: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 16,
    marginBottom: 24,
  },
  linkContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#090d16',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    width: '100%',
  },
  linkText: {
    flex: 1,
    color: '#64748b',
    fontSize: 12,
    marginRight: 8,
  },
  copyBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(124, 58, 237, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
