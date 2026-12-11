export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  userId: string;
  email: string;
  role: string;
}

export interface MessageResponse {
  message: string;
}

export interface CustomerActiveTokenDTO {
  id: string;
  tokenId: string;
  status: 'WAITING' | 'CALLED' | 'SERVING' | 'HOLD' | 'RECOVERY' | 'COMPLETED' | 'CANCELLED' | 'EXITED' | string;
  businessName: string;
  queueName: string;
  myTokenNumber: number;
  currentServing: number;
  estWaitTime: number;
}

export interface NearbyBusinessDTO {
  id: string;
  name: string;
  category: string;
  address: string;
  openQueues: number;
  distance: string;
  openingTime: string;
  closingTime: string;
  contactDetails: string;
  isActive: boolean;
  latitude: number | null;
  longitude: number | null;
  googleMapsUrl: string;
}

export interface TokenInfo {
  number: number;
  name: string;
  status: string;
}

export interface OwnerQueueDTO {
  id: string; // queueId
  name: string;
  status: 'ACTIVE' | 'PAUSED' | 'CLOSED' | string;
  currentToken: number;
  totalWaiting: number;
  estWaitTime: number;
  recentTokens: TokenInfo[];
}

export interface CustomerProfileDTO {
  name: string;
  username: string;
  email: string;
  phoneNumber: string;
  gender: string;
  age: number;
  accessibilityNeeds: string;
}

export interface QueueCreateRequest {
  businessId: string;
  name: string;
  description: string;
  maximumCapacity: number;
  averageServiceTime: number;
  startTime: string;
  endTime: string;
  priorityEnabled: boolean;
  instructions: string;
}

export interface QueueUpdateRequest {
  name: string;
  description: string;
  maximumCapacity: number;
  averageServiceTime: number;
  startTime: string;
  endTime: string;
  priorityEnabled: boolean;
  instructions: string;
}

export interface QueueResponse {
  id: string;
  queueId: string;
  businessId: string;
  name: string;
  description: string;
  status: 'ACTIVE' | 'PAUSED' | 'CLOSED' | string;
  maximumCapacity: number;
  averageServiceTime: number;
  startTime: string;
  endTime: string;
  priorityEnabled: boolean;
  instructions: string;
  createdAt: string;
  updatedAt: string;
  customersWaiting: number;
  estimatedWaitingTime: number;
  currentTokenId: string | null;
  currentTokenNumber: string | null;
}

export interface TokenResponse {
  id: string;
  tokenId: string;
  displayTokenNumber: string;
  queueId: string;
  customerName: string;
  customerType: 'NORMAL' | 'PRIORITY' | 'EMERGENCY' | string;
  status: 'WAITING' | 'CALLED' | 'SERVING' | 'HOLD' | 'RECOVERY' | 'COMPLETED' | 'CANCELLED' | 'EXITED' | string;
  position: number;
  estimatedWaitingTime: number;
  joinedAt: string;
  calledAt: string | null;
  serviceStartedAt: string | null;
}

export interface ActiveQueueResponse {
  queueId: string;
  queueName: string;
  status: 'ACTIVE' | 'PAUSED' | 'CLOSED' | string;
  customersWaiting: number;
  estimatedWaitingTime: number;
  currentServingToken: TokenResponse | null;
  customers: TokenResponse[];
}

export interface RecoveryTokenResponse {
  recoveryId: string;
  customerName: string;
  customerPhone: string;
  originalTokenNumber: string;
  reason: string;
  missedTime: string;
}

export interface WalkInRequest {
  customerName: string;
  phoneNumber: string;
  priority: 'NORMAL' | 'PRIORITY' | 'EMERGENCY' | string;
}

export interface BusinessRegistrationRequest {
  businessName: string;
  businessCategory: string;
  businessAddress: string;
  phoneNumber: string;
  businessDescription: string;
  openingTime: string;
  closingTime: string;
}

export interface BusinessResponse {
  id: string;
  ownerId: string;
  businessName: string;
  businessCategory: string;
  address: {
    doorNumber?: string;
    street?: string;
    area?: string;
    city?: string;
    state?: string;
    country?: string;
    pincode?: string;
  };
  phoneNumber: string;
  businessDescription: string;
  timings: {
    openingTime: string;
    closingTime: string;
  };
  businessLogo: string | null;
  status: 'ACTIVE' | 'INACTIVE' | string;
  location: {
    latitude: number;
    longitude: number;
  } | null;
}

export interface PublicQRCodeResponse {
  qrId: string;
  businessId: string;
  businessName: string;
  queueId?: string;
  queueName?: string;
  businessStatus: 'OPEN' | 'CLOSED' | string;
  qrStatus: 'ACTIVE' | 'INACTIVE' | string;
  estimatedWaitingTime: number;
  currentWaitingCount: number;
  type: 'SHOP' | 'QUEUE' | string;
}

export interface QRCodeResponse {
  id: string;
  qrId: string;
  ownerId: string;
  businessId: string;
  queueId?: string;
  publicIdentifier: string;
  type: 'SHOP' | 'QUEUE' | string;
  status: 'ACTIVE' | 'INACTIVE' | string;
  qrCodeBase64: string;
}
