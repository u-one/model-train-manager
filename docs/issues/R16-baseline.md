# R16 計測表（9f7362d）

## scc 複雑度30以上

| ファイル | 複雑度 | 対応 |
|---|---:|---|
| `src/components/BulkTagEditDialog.tsx` | 35 | R20 |
| `src/lib/server/products.ts` | 48 | R18 |
| `src/components/TagFilter.tsx` | 32 | R20 |
| `src/lib/owned-vehicles-query.ts` | 52 | R17 |
| `src/app/page.tsx` | 31 | R22 |
| `src/app/owned-vehicles/[id]/page.tsx` | 30 | R22 |
| `src/app/admin/owned-vehicles/page.tsx` | 36 | R20 |
| `src/lib/csv-parser.ts` | 51 | R21 |
| `src/app/owned-vehicles/[id]/edit/page.tsx` | 36 | R19 |
| `src/app/admin/tags/page.tsx` | 34 | R20 |
| `src/app/api/owned-vehicles/[id]/route.ts` | 35 | R19 |

## ESLint 全警告

位置は apps/web-next 基準の行・列。無名関数は該当行、画像は要素名を記載。R23 は各作業後に再評価する。

| ファイル | 位置 | 関数・対象 | 規則 | 値 | 対応 |
|---|---|---|---|---:|---|
| `scripts/migrate-set-relationships.mjs` | 66:46 | `const matchingParents = setOwners.filter(parent => {` | complexity | 12 | R23 |
| `src/app/admin/owned-vehicles/page.tsx` | 8:16 | `AdminOwnedVehicles` | max-lines-per-function | 218 | R20 |
| `src/app/admin/owned-vehicles/page.tsx` | 8:16 | `AdminOwnedVehicles` | complexity | 14 | R20 |
| `src/app/admin/owned-vehicles/page.tsx` | 141:34 | `{ownedVehicles.map((vehicle) => (` | complexity | 17 | R20 |
| `src/app/admin/page.tsx` | 16:16 | `AdminDashboard` | max-lines-per-function | 195 | R23 |
| `src/app/admin/page.tsx` | 16:16 | `AdminDashboard` | complexity | 18 | R23 |
| `src/app/admin/products/page.tsx` | 8:16 | `AdminProducts` | max-lines-per-function | 196 | R20 |
| `src/app/admin/products/page.tsx` | 8:16 | `AdminProducts` | complexity | 14 | R20 |
| `src/app/admin/tags/page.tsx` | 8:16 | `AdminTags` | max-lines-per-function | 480 | R20 |
| `src/app/admin/tags/page.tsx` | 8:16 | `AdminTags` | complexity | 16 | R20 |
| `src/app/admin/users/page.tsx` | 19:16 | `AdminUsers` | max-lines-per-function | 204 | R23 |
| `src/app/api/images/[key]/route.ts` | 16:8 | `DELETE` | complexity | 16 | R22 |
| `src/app/api/owned-vehicles/[id]/route.ts` | 38:8 | `GET` | complexity | 13 | R19 |
| `src/app/api/owned-vehicles/route.test.ts` | 91:37 | `describe('GET /api/owned-vehicles', () => {` | max-lines-per-function | 232 | R23 |
| `src/app/api/owned-vehicles/route.test.ts` | 389:38 | `describe('POST /api/owned-vehicles', () => {` | max-lines-per-function | 142 | R23 |
| `src/app/api/products/[id]/set-components/route.ts` | 62:8 | `POST` | complexity | 12 | R18 |
| `src/app/api/products/[id]/tags/route.ts` | 49:8 | `PUT` | complexity | 11 | R20 |
| `src/app/api/products/import/route.test.ts` | 73:39 | `describe('POST /api/products/import', () => {` | max-lines-per-function | 108 | R21 |
| `src/app/api/products/route.test.ts` | 48:31 | `describe('GET /api/products', () => {` | max-lines-per-function | 217 | R23 |
| `src/app/api/stats/user/route.ts` | 7:8 | `GET` | max-lines-per-function | 83 | R23 |
| `src/app/api/tags/[id]/route.ts` | 40:8 | `PUT` | complexity | 12 | R20 |
| `src/app/auth/signin/page.tsx` | 8:16 | `SignIn` | max-lines-per-function | 231 | R23 |
| `src/app/auth/signin/page.tsx` | 8:16 | `SignIn` | complexity | 15 | R23 |
| `src/app/owned-vehicles/[id]/edit/page.tsx` | 15:16 | `EditOwnedVehiclePage` | max-lines-per-function | 119 | R19 |
| `src/app/owned-vehicles/[id]/edit/page.tsx` | 43:5 | `loadData` | complexity | 26 | R19 |
| `src/app/owned-vehicles/page.tsx` | 26:1 | `VehicleCatalog` | max-lines-per-function | 128 | R22 |
| `src/app/page.tsx` | 67:16 | `HomePage` | max-lines-per-function | 274 | R22 |
| `src/app/page.tsx` | 67:16 | `HomePage` | complexity | 15 | R22 |
| `src/app/page.tsx` | 316:52 | `{userStats.recentOwnedVehicles.map((vehicle) => (` | complexity | 13 | R22 |
| `src/app/products/[id]/edit/page.tsx` | 14:16 | `EditProductPage` | max-lines-per-function | 93 | R18 |
| `src/app/products/[id]/edit/page.tsx` | 26:5 | `loadProduct` | complexity | 16 | R18 |
| `src/app/products/new/page.tsx` | 13:1 | `NewProductForm` | max-lines-per-function | 105 | R23 |
| `src/app/products/page.tsx` | 12:16 | `ProductsPage` | max-lines-per-function | 93 | R22 |
| `src/app/products/page.tsx` | 12:16 | `ProductsPage` | complexity | 12 | R22 |
| `src/components/BulkTagEditDialog.tsx` | 21:16 | `BulkTagEditDialog` | max-lines-per-function | 302 | R20 |
| `src/components/CSVPreview.tsx` | 13:16 | `CSVPreview` | max-lines-per-function | 101 | R21 |
| `src/components/ConfirmModal.tsx` | 18:16 | `ConfirmModal` | max-lines-per-function | 91 | R20 |
| `src/components/ConfirmModal.tsx` | 18:16 | `ConfirmModal` | complexity | 11 | R20 |
| `src/components/ImageGallery.tsx` | 15:16 | `ImageGallery` | max-lines-per-function | 128 | R22 |
| `src/components/ImageGallery.tsx` | 72:13 | `img` | @next/next/no-img-element | — | R22 |
| `src/components/ImageGallery.tsx` | 127:13 | `img` | @next/next/no-img-element | — | R22 |
| `src/components/ImageUploader.tsx` | 23:16 | `ImageUploader` | max-lines-per-function | 169 | R22 |
| `src/components/ImageUploader.tsx` | 23:16 | `ImageUploader` | complexity | 13 | R22 |
| `src/components/ImageUploader.tsx` | 192:15 | `img` | @next/next/no-img-element | — | R22 |
| `src/components/Navigation.tsx` | 8:16 | `Navigation` | max-lines-per-function | 84 | R23 |
| `src/components/OwnedVehicleCard.tsx` | 11:16 | `OwnedVehicleCard` | complexity | 16 | R23 |
| `src/components/OwnedVehicleListItem.tsx` | 12:16 | `OwnedVehicleListItem` | max-lines-per-function | 87 | R22 |
| `src/components/OwnedVehicleListItem.tsx` | 12:16 | `OwnedVehicleListItem` | complexity | 22 | R22 |
| `src/components/Pagination.tsx` | 7:16 | `Pagination` | max-lines-per-function | 97 | R23 |
| `src/components/ProductFormTagSelector.tsx` | 17:16 | `ProductFormTagSelector` | max-lines-per-function | 151 | R20 |
| `src/components/ProductListItem.tsx` | 11:16 | `ProductListItem` | max-lines-per-function | 124 | R22 |
| `src/components/ProductListItem.tsx` | 11:16 | `ProductListItem` | complexity | 18 | R22 |
| `src/components/TagFilter.tsx` | 27:16 | `TagFilter` | max-lines-per-function | 216 | R20 |
| `src/components/catalog/CatalogLayout.tsx` | 14:16 | `CatalogLayout` | max-lines-per-function | 158 | R22 |
| `src/components/catalog/CatalogLayout.tsx` | 14:16 | `CatalogLayout` | complexity | 15 | R22 |
| `src/components/catalog/ProductResults.tsx` | 17:16 | `ProductResults` | max-lines-per-function | 95 | R22 |
| `src/components/catalog/ProductResults.tsx` | 17:16 | `ProductResults` | complexity | 11 | R22 |
| `src/components/catalog/VehicleActions.tsx` | 15:16 | `VehicleActions` | max-lines-per-function | 147 | R22 |
| `src/components/owned-vehicles/OwnedVehicleFormFields.tsx` | 29:16 | `OwnedVehicleFormFields` | max-lines-per-function | 116 | R23 |
| `src/components/owned-vehicles/OwnedVehicleFormFields.tsx` | 29:16 | `OwnedVehicleFormFields` | complexity | 14 | R23 |
| `src/components/products/ProductFormFields.tsx` | 19:16 | `ProductFormFields` | max-lines-per-function | 104 | R23 |
| `src/hooks/useCatalogList.ts` | 14:8 | `useCatalogList` | complexity | 14 | R22 |
| `src/lib/contracts/owned-vehicle.ts` | 47:8 | `ownedVehicleInputToData` | complexity | 12 | R19 |
| `src/lib/contracts/product.ts` | 38:8 | `productInputToCreateData` | complexity | 12 | R23 |
| `src/lib/csv-parser.test.ts` | 73:29 | `describe('parseProductCSV', () => {` | max-lines-per-function | 83 | R21 |
| `src/lib/forms/owned-vehicle.ts` | 3:8 | `ownedVehicleFormToApiInput` | complexity | 31 | R19 |
| `src/lib/forms/product.ts` | 3:8 | `productFormToApiInput` | complexity | 13 | R18 |
| `src/lib/forms/product.ts` | 9:10 | `.map(vehicle => ({` | complexity | 11 | R18 |
| `src/lib/owned-vehicles-query.ts` | 37:8 | `buildUserWhereClause` | complexity | 13 | R17 |
| `src/lib/server/api-errors.ts` | 28:8 | `apiErrorResponse` | complexity | 11 | R23 |
| `src/lib/server/image-auth.ts` | 21:8 | `authorizeImageEntity` | complexity | 17 | R22 |
| `src/lib/server/products.ts` | 173:8 | `convertIndependentVehiclesToProducts` | complexity | 15 | R18 |
