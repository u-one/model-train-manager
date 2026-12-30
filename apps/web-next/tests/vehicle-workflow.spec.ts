import { test, expect, type Page } from '@playwright/test'

// 専用のローカルDBに A・B・管理者と照合先製品を用意したときだけ実行する。
const baseURL = process.env.VEHICLE_TEST_URL
const password = process.env.VEHICLE_TEST_PASSWORD
test.skip(!baseURL || !password || !['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname), '一時DB用の接続先と検証アカウントが必要')
test.use({ baseURL, launchOptions: { executablePath: process.env.VEHICLE_TEST_CHROMIUM } })

async function login(page: Page, email: string) {
  await page.goto('/auth/signin')
  await page.locator('#email').fill(email)
  await page.locator('#password').fill(password!)
  await page.locator('button[type="submit"]').click()
  await page.waitForURL('/')
}

async function search(page: Page, id: string) {
  await page.goto('/owned-vehicles')
  await page.getByPlaceholder('管理ID・車両名で検索').fill(id)
  return page.getByText(id, { exact: true })
}

async function importVehicle(page: Page, id: string, productCode: string) {
  await page.goto('/import')
  const csv = [
    'No,分類,系統,,,セット/単品,形式,メーカー,品番,定価,税抜,税込,入手場所,購入日,ID',
    '1,検証,車両,,,,,KATO,' + productCode + ',,,0,店,2024/2/29,' + id
  ].join('\n')
  await page.locator('input[type=file]').nth(1).setInputFiles({
    name: 'vehicles.csv', mimeType: 'text/csv', buffer: Buffer.from(csv)
  })
  const response = page.waitForResponse(res => res.url().endsWith('/api/owned-vehicles/import'))
  await page.getByRole('button', { name: 'インポート実行' }).last().click()
  return (await (await response).json()).results
}

test('CSV製品照合・編集・利用者分離・管理者の選択削除', async ({ page, browser }) => {
  test.setTimeout(90000)
  const id = 'e2e-' + Date.now()
  const other = await browser.newPage({ baseURL })
  const admin = await browser.newPage({ baseURL })
  await login(page, 'A@example.test')
  const imported = await importVehicle(page, id, '1')
  expect(imported).toMatchObject({ successCount: 1, linkedCount: 1 })
  await (await search(page, id)).click()
  await expect(page.getByRole('heading', { name: id })).toBeVisible()
  const path = new URL(page.url()).pathname
  const api = '/api' + path
  const before = await (await page.request.get(api)).json()
  expect(before.product).toMatchObject({ brand: 'KATO', productCode: '1' })
  await page.getByRole('button', { name: '編集' }).click()
  const field = page.locator('#management-id')
  await expect(field).toHaveValue(id)
  await expect(page.locator('#purchase-price-in-tax')).toHaveValue('0')
  await field.fill(id + '-edited')
  page.on('dialog', dialog => dialog.accept())
  await page.route('**' + api, route => route.fulfill({ status: 500, json: { error: '検証用エラー' } }), { times: 1 })
  const save = page.getByRole('button', { name: '保有車両を更新' })
  await save.click()
  await expect(save).toBeEnabled()
  await expect(field).toHaveValue(id + '-edited')
  await save.click()
  await expect(page.getByRole('heading', { name: id + '-edited' })).toBeVisible()
  await expect(await search(page, id + '-edited')).toBeVisible()
  expect((await other.request.get(api)).status()).toBe(401)
  await login(other, 'B@example.test')
  for (const viewer of [page, other]) {
    const stats = await (await viewer.request.get('/api/stats/user')).json()
    await viewer.goto('/')
    const summary = viewer.getByRole('heading', { name: '保有車両数', exact: true }).locator('..')
    await expect(summary.getByText(stats.totalOwnedVehicles + '両', { exact: true })).toBeVisible()
    await viewer.goto('/products/' + before.productId)
    await expect(viewer.getByRole('heading', { name: /保有状況/ })).toBeVisible()
    await expect(viewer.getByText(id + '-edited', { exact: true })).toHaveCount(viewer === page ? 1 : 0)
  }
  await login(admin, 'admin@example.test')
  for (const visitor of [other, admin]) {
    expect((await visitor.request.get(api)).status()).toBe(404)
    expect((await visitor.request.delete(api)).status()).toBe(404)
    expect((await visitor.request.put(api, { data: {
      managementId: 'denied', vehicleType: 'PRODUCT', productId: before.productId,
      currentStatus: 'NORMAL', storageCondition: 'WITH_CASE'
    } })).status()).toBe(404)
    expect((await visitor.request.patch(api, { data: { imageUrls: [] } })).status()).toBe(403)
  }
  expect((await other.request.delete('/api/admin/owned-vehicles', {
    data: { ownedVehicleIds: [before.id] }
  })).status()).toBe(403)
  expect((await (await page.request.get(api)).json()).managementId).toBe(id + '-edited')
  await admin.goto('/admin/owned-vehicles')
  await admin.getByPlaceholder('製品名・メーカー・ユーザー名で検索').fill(id + '-edited')
  const boxes = admin.getByRole('checkbox')
  await expect(boxes).toHaveCount(2)
  await boxes.last().check()
  await admin.getByText(/選択項目を削除/).click()
  admin.on('dialog', dialog => dialog.accept())
  const deleted = admin.waitForResponse(res => res.request().method() === 'DELETE')
  await admin.getByText('削除実行').click()
  expect((await (await deleted).json()).deletedCount).toBe(1)
  expect((await page.request.get(api)).status()).toBe(404)
  await other.close()
  await admin.close()
})

test('未照合のCSV車両は一般メモを編集しても品番を失わない', async ({ page }) => {
  const id = 'unmatched-' + Date.now()
  await login(page, 'A@example.test')
  expect(await importVehicle(page, id, id)).toMatchObject({ successCount: 1, independentCount: 1 })
  await (await search(page, id)).click()
  await expect(page.getByRole('heading', { name: id })).toBeVisible()
  const api = '/api' + new URL(page.url()).pathname
  try {
    await page.getByRole('button', { name: '編集' }).click()
    await page.locator('#vehicle-notes').fill('確認済み')
    await page.getByRole('button', { name: '保有車両を更新' }).click()
    await expect(page.getByRole('heading', { name: id })).toBeVisible()
    expect(await (await page.request.get(api)).json()).toMatchObject({
      notes: '確認済み', independentVehicle: { brand: 'KATO', productCode: id }
    })
  } finally {
    expect((await page.request.delete(api)).status()).toBe(200)
  }
})

test('他人の車両への紐付けは製品登録も取り消し、本人の登録だけが確定する', async ({ page, browser }) => {
  await login(page, 'A@example.test')
  const admin = await browser.newPage({ baseURL })
  await login(admin, 'admin@example.test')
  const code = 'link-' + Date.now()
  expect(await importVehicle(page, code, code)).toMatchObject({ independentCount: 1 })
  const list = await (await page.request.get('/api/owned-vehicles?search=' + code)).json()
  expect(list.ownedVehicles).toHaveLength(1)
  const vehicleId = list.ownedVehicles[0].id
  const data = { name: code, brand: 'KATO', productCode: code, type: 'SINGLE', linkOwnedVehicleId: vehicleId }
  let productId: number | undefined
  try {
    expect((await admin.request.post('/api/products', { data })).status()).toBe(404)
    const products = await (await page.request.get('/api/products?search=' + code)).json()
    expect(products.pagination.total).toBe(0)
    const created = await page.request.post('/api/products', { data })
    expect(created.status()).toBe(201)
    productId = (await created.json()).id
    expect(productId).toBeGreaterThan(0)
    const saved = await (await page.request.get('/api/owned-vehicles/' + vehicleId)).json()
    expect(saved).toMatchObject({ productId, independentVehicle: null })
  } finally {
    await page.request.delete('/api/owned-vehicles/' + vehicleId)
    if (productId) await admin.request.delete('/api/products/' + productId)
    await admin.close()
  }
})

test('本人が登録した画像は削除後にフォームを保存しなくても車両の参照から消える', async ({ page }) => {
  await login(page, 'A@example.test')
  const name = 'image-' + Date.now()
  const created = await page.request.post('/api/owned-vehicles', { data: {
    managementId: name, vehicleType: 'INDEPENDENT', independentVehicle: { name },
    currentStatus: 'NORMAL', storageCondition: 'WITH_CASE'
  } })
  expect(created.status()).toBe(201)
  const entity = { entityType: 'owned-vehicle', entityId: String((await created.json()).id) }
  const vehicle = '/api/owned-vehicles/' + entity.entityId
  let imagePath: string | undefined
  try {
    const upload = await page.request.post('/api/images/upload', { multipart: {
      ...entity,
      file: {
        name: 'pixel.png', mimeType: 'image/png',
        buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')
      }
    } })
    expect(upload.status()).toBe(200)
    const { url } = await upload.json()
    imagePath = '/api/images/' + encodeURIComponent(url)
    expect((await page.request.patch(vehicle, { data: { imageUrls: [url] } })).status()).toBe(200)
    expect((await (await page.request.get(vehicle)).json()).imageUrls).toEqual([url])

    const deleted = await page.request.delete(imagePath, { params: entity })
    expect(deleted.status()).toBe(200)
    expect(await deleted.json()).toMatchObject({ message: 'Image deleted successfully' })
    imagePath = undefined
    expect((await (await page.request.get(vehicle)).json()).imageUrls).toEqual([])
  } finally {
    if (imagePath) await page.request.delete(imagePath, { params: entity })
    await page.request.delete(vehicle)
  }
})

test('管理者だけがユーザー一覧を取得し、認証用の列は含まない', async ({ page }) => {
  expect((await page.request.get('/api/admin/users')).status()).toBe(401)
  await login(page, 'admin@example.test')
  const response = await page.request.get('/api/admin/users')
  expect(response.status()).toBe(200)
  const { users } = await response.json()
  expect(users.length).toBeGreaterThanOrEqual(3)
  for (const user of users) expect(Object.keys(user).sort()).toEqual([
    '_count', 'createdAt', 'email', 'emailVerified', 'id', 'image', 'name', 'updatedAt'
  ])
})

test('タグ付きセットの構成車両を一度だけ登録し、本人だけが整備記録を追加できる', async ({ page, browser }) => {
  const admin = await browser.newPage({ baseURL })
  await login(admin, 'admin@example.test')
  await login(page, 'A@example.test')
  const name = 'set-' + Date.now()
  const tag = { name, category: '検証' }
  expect((await page.request.post('/api/tags', { data: tag })).status()).toBe(403)
  const created = await admin.request.post('/api/tags', { data: tag })
  expect(created.status()).toBe(201)
  const tagId = (await created.json()).id
  const products: number[] = []
  const vehicles: number[] = []
  try {
    const set = await page.request.post('/api/products', { data: {
      brand: 'KATO', name, productCode: name, type: 'SET', tagIds: [tagId]
    } })
    expect(set.status()).toBe(201)
    const { id, productTags } = await set.json()
    products.push(id)
    expect(productTags[0].tag.id).toBe(tagId)
    const child = await page.request.post('/api/products', { data: {
      brand: 'KATO', name: name + '-child', productCode: name + '-1',
      type: 'SET_SINGLE', parentCode: name, setProductIds: [id]
    } })
    expect(child.status()).toBe(201)
    const componentId = (await child.json()).id
    products.push(componentId)

    const saved = await page.request.post('/api/owned-vehicles', { data: {
      managementId: name, vehicleType: 'PRODUCT', productId: id,
      currentStatus: 'NORMAL', storageCondition: 'WITH_CASE'
    } })
    expect(saved.status()).toBe(201)
    const vehicle = await saved.json()
    vehicles.push(vehicle.id)
    expect(vehicle.componentOwnedVehicles).toHaveLength(1)
    const [component] = vehicle.componentOwnedVehicles
    vehicles.push(component.id)
    expect(component).toMatchObject({ parentSetOwnedVehicleId: vehicle.id, productId: componentId })
    const endpoint = '/api/owned-vehicles/' + component.id
    const data = { maintenanceDate: '2024-02-29', content: name }
    expect((await admin.request.post(endpoint + '/maintenance', { data })).status()).toBe(404)
    expect((await page.request.post(endpoint + '/maintenance', { data })).status()).toBe(201)
    const detail = await (await page.request.get(endpoint)).json()
    expect(detail.maintenanceRecords).toMatchObject([{ content: name }])
  } finally {
    for (const id of vehicles.reverse()) await page.request.delete('/api/owned-vehicles/' + id)
    for (const id of products.reverse()) await admin.request.delete('/api/products/' + id)
    await admin.request.delete('/api/tags/' + tagId)
    await admin.close()
  }
})
