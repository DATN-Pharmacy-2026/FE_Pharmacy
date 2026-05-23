# Swagger Exports

## Important: FE Call Path

- FE **khong** goi truc tiep tung service (`identity-service`, `commerce-service`, `operation-service`, ...).
- FE phai goi qua **Gateway** voi base URL duy nhat:
  - `${VITE_API_BASE_URL}/api`
- Vi vay khi tich hop FE:
  - Uu tien doc `gateway.openapi.json` de biet route public qua Gateway.
  - Cac file `*-service.openapi.json` dung de doi chieu contract domain/pham vi payload-response cua tung service phia sau Gateway.

## Files

Generated OpenAPI JSON files:

- C:/Users/LongLe/Documents/PharmaProject/UI-PHARMACY/swagger/gateway.openapi.json
- C:/Users/LongLe/Documents/PharmaProject/UI-PHARMACY/swagger/identity-service.openapi.json
- C:/Users/LongLe/Documents/PharmaProject/UI-PHARMACY/swagger/commerce-service.openapi.json
- C:/Users/LongLe/Documents/PharmaProject/UI-PHARMACY/swagger/operation-service.openapi.json
- C:/Users/LongLe/Documents/PharmaProject/UI-PHARMACY/swagger/reporting-setting-service.openapi.json
- C:/Users/LongLe/Documents/PharmaProject/UI-PHARMACY/swagger/notification-service.openapi.json

Functional API matrix for FE:

- C:/Users/LongLe/Documents/PharmaProject/UI-PHARMACY/swagger/API_FUNCTION_PAYLOAD_MATRIX.md

Regenerate:

```bash
cd BE_Pharmacy
npx ts-node -r tsconfig-paths/register scripts/export-swagger.ts
```
