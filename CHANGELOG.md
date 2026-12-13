# Changelog

Bu dosya SDK'daki önemli değişiklikleri listeler.

This file documents notable changes in the SDK.

## Sürüm / Version

- Türkçe: Bu değişiklikler `2.0.2` sürümünde yer alır.
- English: These changes are included in version `2.0.2`.

## Türkçe

### 2.0.2

- Bakiye sorgusu hem bakiye hem de borç tutarını döndürür.
- Liste metotları sayfalama olmasa da `data` alanını korur. `order.itemIDs` bir metin dizisidir.
- Otomatik tekrarlar geçici GET hatalarıyla sınırlıdır. Zaman aşımı her denemede yanıt gövdesini de kapsar.

### 2.0.1

- Temiz pnpm kurulumlarında TypeScript derlemesi için Node tipleri doğrudan geliştirme bağımlılığı olarak tanımlandı.

### 2.0.0

- Ham istek gövdesi, teslimat kimliği ve zaman damgasıyla HMAC-SHA256 webhook imzası doğrulanabilir. Kayıtlı webhook kimliğiyle imzalı test teslimatı gönderilebilir.
- Webhook doğrulaması artık varsayılan olarak açık. Alıcıyı güncellerken aboneliğin imza anahtarını doğrulama çağrısına verin.

### 1.5.0

- `organizations.getCurrent()` API token’ına bağlı organizasyonun kimliğini ve varsa varsayılan gönderici adresinin kimliğini döndürür.

### 1.4.0

- Tüm yeni gönderilerde alıcı adresi zorunludur; gönderici adresi verilmezse kurumun varsayılan gönderici adresi kullanılır.
- `shipments.create(...)` ile referans gönderi olmadan `isReturn: true` ve gönderici/alıcı için bağımsız ID veya satır içi adres seçimi desteklenir.
- `examples/incoming-shipment.mjs` eklendi.

### 1.3.0

#### Eklendi

- `transactions.createReturn(...)` ile iadeyi oluşturup etiketi hemen satın alma akışı eklendi.
- İki yeni iade örneği eklendi:
  - `examples/return-shipment.mjs`
  - `examples/return-transaction.mjs`

#### Değişti

- `shipments.createReturn(...)` artık shipment-only iade akışıdır ve etiketi satın almaz.
- İade dokümanı iki akışı ayrı anlatır.
- README örnekleri, etiketin daha sonra `transactions.acceptOffer(...)` ile satın alınabileceğini açıklar.

## English

### 2.0.2

- Organization balance requests return both balance and debt.
- List methods retain `data` even without pagination. `order.itemIDs` is a string array.
- Only transient GET failures are retried. Each attempt has a timeout that includes reading the response body.

### 2.0.1

- Declare Node types as a direct development dependency so TypeScript builds after a clean pnpm install.

### 2.0.0

- Verify HMAC-SHA256 webhook signatures over the raw request body, delivery ID and timestamp. Send a signed test delivery using the registered webhook ID.
- Webhook verification is now enabled by default. When upgrading a receiver, pass the subscription signing secret to the verifier.

### 1.5.0

- `organizations.getCurrent()` returns the organization ID for the API token and the default sender address ID, if configured.

### 1.4.0

- All new shipments require a recipient address; the organization default sender address is used when no sender is provided.
- `shipments.create(...)` supports independent incoming returns with `isReturn: true`; the backend reverses the delivery direction for carriers.
- Added `examples/incoming-shipment.mjs`.

### 1.3.0

#### Added

- Added `transactions.createReturn(...)` for creating a return shipment and purchasing the label immediately.
- Added return examples for:
  - `examples/return-shipment.mjs`
  - `examples/return-transaction.mjs`

#### Changed

- `shipments.createReturn(...)` now represents the shipment-only return flow and does not purchase the label.
- Return documentation now explains the two return flows separately.
- README examples now document that label purchase can be performed later with `transactions.acceptOffer(...)`.
