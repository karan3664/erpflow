# Mobile Architecture

# Nexera Platform — React Native + Expo

## Stack

- **Framework:** Expo SDK 52+ (managed workflow)
- **Navigation:** Expo Router (file-based)
- **State:** Zustand + MMKV (persistent storage)
- **API:** Axios with offline queue
- **UI:** NativeWind (Tailwind for RN) + custom components
- **Camera/Scan:** expo-camera, expo-barcode-scanner
- **Location:** expo-location (geo attendance)
- **Push:** expo-notifications + Firebase FCM
- **Offline:** Custom sync engine with MMKV queue

## App Structure

```
app/
├── _layout.tsx                # Root layout, auth check
├── (auth)/
│   ├── login.tsx
│   ├── otp.tsx
│   └── tenant-select.tsx
├── (tabs)/
│   ├── _layout.tsx            # Tab navigator
│   ├── index.tsx              # Home dashboard
│   ├── attendance.tsx
│   ├── tasks.tsx
│   ├── notifications.tsx
│   └── profile.tsx
├── crm/
│   ├── leads.tsx
│   ├── lead/[id].tsx
│   └── customers.tsx
├── sales/
│   ├── quotations.tsx
│   └── orders.tsx
├── inventory/
│   ├── scan.tsx               # Barcode/QR scanner
│   ├── stock-check.tsx
│   └── transfer.tsx
├── service/
│   ├── tickets.tsx
│   ├── ticket/[id].tsx
│   └── job-card/[id].tsx
└── manager/
    ├── approvals.tsx
    └── reports.tsx
```

## Offline Sync Engine

```mermaid
flowchart LR
    ACTION[User Action] --> QUEUE[MMKV Offline Queue]
    QUEUE --> CHECK{Online?}
    CHECK -->|Yes| SYNC[Sync to API]
    CHECK -->|No| STORE[Store locally]
    SYNC --> SERVER[NestJS API]
    STORE --> WAIT[Wait for connectivity]
    WAIT --> SYNC
    SERVER --> RESOLVE[Conflict Resolution]
    RESOLVE --> LOCAL[Update local state]
```

### Sync Strategy

- **Attendance records:** Queue locally, batch sync every 30s when online
- **Lead updates:** Optimistic local update, sync on reconnect
- **Stock scans:** Immediate sync if online; queue if offline
- **Conflict resolution:** Server wins for financial data; latest timestamp wins for notes/tasks

### Offline Queue Schema (MMKV)

```typescript
interface OfflineAction {
  id: string;
  type: "CREATE" | "UPDATE" | "DELETE";
  module: string;
  endpoint: string;
  payload: object;
  createdAt: string;
  retryCount: number;
}
```

## Feature Modules (Mobile)

### Employee

- Geo-fenced check-in/check-out with photo capture
- Leave request submission and status tracking
- Task list with push notification reminders
- In-app notification center

### Sales

- Lead list with call/email/WhatsApp quick actions
- Customer directory with search
- Quotation creation (simplified mobile form)
- Order status tracking
- GPS location logging for field visits

### Service

- Ticket list filtered by assignment
- Job card with photo upload (before/after)
- Customer signature capture (canvas)
- OTP-based job completion verification
- Offline photo queue (sync when online)

### Inventory

- Barcode/QR scanner for product lookup
- Stock level check by warehouse
- Stock transfer initiation
- Batch/serial number scanning

### Manager

- Pending approval queue (leave, purchase, expenses)
- Branch KPI dashboard
- Team attendance overview

## Authentication

- Login with tenant slug + email + password
- Biometric unlock (Face ID / fingerprint) after first login
- Token stored in SecureStore (not AsyncStorage)
- Auto-refresh on 401 with silent token renewal

## Push Notifications

```
Firebase FCM → Expo Push → Device
```

Notification types:

- Task assigned / due
- Approval pending
- Lead assigned
- Ticket updated
- Subscription expiry warning (admin only)

## Module Entitlement

Mobile features gated by subscription `mobileAccess` flag and module entitlements:

```typescript
const { subscription } = useAuthStore();
const canUseCRM =
  subscription.modules.includes("CRM") && subscription.mobileAccess;
```

## Performance Targets

| Metric                  | Target        |
| ----------------------- | ------------- |
| App launch (cold)       | < 3s          |
| Screen transition       | < 300ms       |
| Offline action queue    | < 100ms write |
| Sync batch (50 records) | < 5s          |
| Barcode scan response   | < 500ms       |
