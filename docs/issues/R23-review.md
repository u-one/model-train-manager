# R23 残存警告と再評価条件

[R24の再検証](R24.md)で複雑度警告は0件、全警告は30件になった。以下はR23時点の記録。

2026-12-30、[R16](R16-baseline.md)と同じ設定で計測。パスは apps/web-next 基準。全42件が既存の規則による警告。抑制設定は変更していない。

## 複雑度の警告9件

| ファイル | 行 | 対象 | 値 | 維持理由と再検討の時期 |
|---|---:|---|---:|---|
| `scripts/migrate-set-relationships.mjs` | 66 | matchingParents の filter | 12 | R23 移行専用の旧マーカー照合。次の移行要件が出た時に照合規則を再評価。 |
| `src/app/admin/page.tsx` | 16 | AdminDashboard | 18 | R23 管理トップの集計表示。統計項目の追加時に分ける。 |
| `src/app/api/products/[id]/set-components/route.ts` | 62 | POST | 12 | R18 構成製品の個別登録API。入力契約の変更時に検証を整理。 |
| `src/app/api/products/[id]/tags/route.ts` | 49 | PUT | 11 | R20 製品別のタグ置換API。次の認可・入力契約変更時に整理。 |
| `src/app/api/tags/[id]/route.ts` | 40 | PUT | 12 | R20 タグマスタの更新API。次の重複判定変更時に整理。 |
| `src/app/products/[id]/edit/page.tsx` | 26 | loadProduct | 16 | R18 製品編集の初期値。製品フォーム変更時に作成画面と比較。 |
| `src/components/ProductListItem.tsx` | 11 | ProductListItem | 18 | R22 製品行の任意項目。カードと表示仕様を変更する時に共通化を再検討。 |
| `src/components/owned-vehicles/OwnedVehicleFormFields.tsx` | 29 | OwnedVehicleFormFields | 14 | R19 登録・編集共通の入力欄。項目追加時に購入・車両情報の分割を再検討。 |
| `src/lib/server/api-errors.ts` | 28 | apiErrorResponse | 11 | R23 APIエラー変換。新しいエラーコード追加時に対応表を検討。 |

## 関数長30件と画像3件

R23ではJSXの表示とテストのグループを行数だけで細分化しない。次回の画面変更で独立した操作が増えた場合は抽出を検討する。画像はローカルと外部URLを扱うため、最適化対象の配信元とサイズを確定してから置き換える。

| ファイル | 行 | 規則 |
|---|---:|---|
| `src/app/admin/owned-vehicles/page.tsx` | 10 | max-lines-per-function |
| `src/app/admin/page.tsx` | 16 | max-lines-per-function |
| `src/app/admin/products/page.tsx` | 8 | max-lines-per-function |
| `src/app/admin/tags/page.tsx` | 10 | max-lines-per-function |
| `src/app/admin/users/page.tsx` | 19 | max-lines-per-function |
| `src/app/api/owned-vehicles/route.test.ts` | 91 | max-lines-per-function |
| `src/app/api/owned-vehicles/route.test.ts` | 435 | max-lines-per-function |
| `src/app/api/products/import/route.test.ts` | 73 | max-lines-per-function |
| `src/app/api/products/route.test.ts` | 48 | max-lines-per-function |
| `src/app/api/stats/user/route.ts` | 7 | max-lines-per-function |
| `src/app/auth/signin/page.tsx` | 8 | max-lines-per-function |
| `src/app/owned-vehicles/page.tsx` | 26 | max-lines-per-function |
| `src/app/page.tsx` | 17 | max-lines-per-function |
| `src/app/products/[id]/edit/page.tsx` | 14 | max-lines-per-function |
| `src/app/products/new/page.tsx` | 13 | max-lines-per-function |
| `src/components/BulkTagEditDialog.tsx` | 13 | max-lines-per-function |
| `src/components/CSVPreview.tsx` | 13 | max-lines-per-function |
| `src/components/ConfirmModal.tsx` | 18 | max-lines-per-function |
| `src/components/ImageGallery.tsx` | 15 | max-lines-per-function |
| `src/components/ImageGallery.tsx` | 72 | @next/next/no-img-element |
| `src/components/ImageGallery.tsx` | 127 | @next/next/no-img-element |
| `src/components/ImageUploader.tsx` | 50 | @next/next/no-img-element |
| `src/components/Navigation.tsx` | 8 | max-lines-per-function |
| `src/components/Pagination.tsx` | 7 | max-lines-per-function |
| `src/components/ProductFormTagSelector.tsx` | 17 | max-lines-per-function |
| `src/components/ProductListItem.tsx` | 11 | max-lines-per-function |
| `src/components/TagFilter.tsx` | 21 | max-lines-per-function |
| `src/components/catalog/CatalogLayout.tsx` | 14 | max-lines-per-function |
| `src/components/catalog/ProductResults.tsx` | 17 | max-lines-per-function |
| `src/components/catalog/VehicleActions.tsx` | 15 | max-lines-per-function |
| `src/components/owned-vehicles/OwnedVehicleFormFields.tsx` | 29 | max-lines-per-function |
| `src/components/products/ProductFormFields.tsx` | 19 | max-lines-per-function |
| `src/lib/csv-parser.test.ts` | 73 | max-lines-per-function |

## scc と検証範囲

- 実装の複雑度30以上は11→2ファイル。csv-parser.ts（51）はR21で一致を確認し、保有詳細（30）はR15で表示単位に分割済み。ともに関数の複雑度警告はない。
- Vitestの未通過分岐には保有詳細の旧セット照合、編集の初期値、画像送信のエラー処理、製品登録の一部、タグの通信失敗等がある。別プロセスの実DB・ブラウザの実行分はカバレッジに含まれない。
- Chromium の再実行は専用のローカルDBで行う。A@example.test、B@example.test、admin@example.test を共通の検証用パスワードで作成し、最後の1名を ADMIN_EMAILS に指定。KATO・品番1の単品を1件登録する。VEHICLE_TEST_URL にローカルアプリのURL、VEHICLE_TEST_PASSWORD に検証用パスワードを設定し、必要なら VEHICLE_TEST_CHROMIUM で実行ファイルを指定する。apps/web-next で `npx playwright test tests/vehicle-workflow.spec.ts --project=chromium` を実行する。テストが作成した車両1件を選択削除する。
