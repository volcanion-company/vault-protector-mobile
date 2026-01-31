# Tối ưu hiệu năng Crypto cho Mobile

## Vấn đề hiện tại
Với PBKDF2 thuần JavaScript, thời gian derive key có thể mất 2-3 giây trên thiết bị cũ.

## Giải pháp đã triển khai

### 1. Tối ưu PBKDF2 Implementation
- File: `src/services/crypto/pbkdf2.ts`
- Sử dụng TypedArrays và pre-allocated buffers
- Đồng bộ cho ít iterations (< 10,000), async với UI yielding cho nhiều iterations
- Thời gian ước tính: **~300-500ms cho 5,000 iterations**

### 2. Dynamic Iterations
- Dev mode (`__DEV__`): 5,000 iterations (~300-500ms)
- Production: 100,000 iterations (~2-3s)
- File: `src/config/env.ts`

## Nâng cấp lên Native Crypto (Khuyến nghị cho Production)

### Bước 1: Cài đặt react-native-quick-crypto

```bash
# Cài đặt packages
npx expo install react-native-quick-crypto react-native-nitro-modules

# Prebuild để tạo native code
npx expo prebuild
```

### Bước 2: Cấu hình polyfill

Thêm vào đầu file `index.ts`:

```typescript
import { install } from 'react-native-quick-crypto';
install(); // Polyfill global.crypto
```

### Bước 3: Cập nhật encryption service

Tạo file `src/services/crypto/native-pbkdf2.ts`:

```typescript
import { pbkdf2Sync } from 'react-native-quick-crypto';

export async function deriveKeyFromPasswordNative(
  password: string,
  salt: Uint8Array,
  iterations: number = 310000 // OWASP recommendation
): Promise<Uint8Array> {
  // Native implementation - ~50-100ms cho 310,000 iterations
  const derived = pbkdf2Sync(
    password,
    Buffer.from(salt),
    iterations,
    64,
    'sha256'
  );
  return new Uint8Array(derived);
}
```

### Bước 4: Hybrid detection (hỗ trợ cả Expo Go và Dev Build)

```typescript
// src/services/crypto/index.ts
let useNativeCrypto = false;

try {
  require('react-native-quick-crypto');
  useNativeCrypto = true;
} catch {
  console.log('Native crypto not available, using JS implementation');
}

export async function deriveKey(password: string, salt: Uint8Array) {
  if (useNativeCrypto) {
    const { deriveKeyFromPasswordNative } = require('./native-pbkdf2');
    return deriveKeyFromPasswordNative(password, salt, 310000);
  }
  
  // Fallback to JS implementation
  const { deriveKeyFromPassword } = require('./encryption');
  return deriveKeyFromPassword(password, salt);
}
```

## So sánh hiệu năng

| Implementation | Iterations | Thời gian (ước tính) |
|---------------|------------|---------------------|
| JS (cũ) | 10,000 | 2-3s |
| JS (tối ưu) | 5,000 | 300-500ms |
| JS (tối ưu) | 100,000 | 2-3s |
| Native (quick-crypto) | 310,000 | 50-100ms |

## Khuyến nghị

1. **Development (Expo Go)**: Dùng JS implementation với 5,000 iterations
2. **Production**: Dùng native implementation với 310,000 iterations (OWASP recommendation)

## Lưu ý bảo mật

- **Không bao giờ** sử dụng ít hơn 100,000 iterations trong production
- Argon2id vẫn là lựa chọn tốt hơn PBKDF2, nhưng chưa có native support tốt trên React Native
- Khi chuyển sang native crypto, cần migration strategy cho users đang dùng JS-derived keys
