import assert from 'node:assert/strict'
import { photo } from '../../database/demo/seed.mjs'

export async function checkImages(base, owner, other, review) {
  const request = async (path, token, expected, options = {}) => {
    const response = await fetch(base + path, {
      ...options,
      headers: token ? { Authorization: 'Bearer ' + token } : {},
    })
    assert.equal(
      response.status,
      expected,
      'image check expected ' + expected + ' received ' + response.status,
    )
    return response
  }
  const upload = async (input, files, status, id, keep = []) => {
    const form = new FormData()
    const json = (value) =>
      new Blob([JSON.stringify(value)], { type: 'application/json' })
    form.set('review', json(input))
    if (id) form.set('keep', json(keep))
    for (const file of files) form.append('files', file, '../original')
    const response = await request(
      id ? 'reviews/' + id + '/illustrated' : 'reviews/illustrated',
      owner,
      status,
      { method: id ? 'PUT' : 'POST', body: form },
    )
    if (response.ok) return (await response.json()).data
  }
  const source = photo('mug')
  await upload(review, [source, source, source, source], 400)
  await upload(review, [new Blob(['not a photo'], { type: 'image/png' })], 400)
  await upload(review, [new Blob([source], { type: 'image/jpeg' })], 400)
  await upload(
    review,
    [new Blob([new Uint8Array(5242881)], { type: 'image/png' })],
    413,
  )
  const row = await upload(
    review,
    [source, photo('cake'), photo('clover')],
    201,
  )
  const path = 'reviews/' + row.id
  const [a, b, c] = row.images
  const file = path + '/images/' + a
  await request(file, null, 401)
  await request(file, other, 404)
  const jpeg = await (await request(file, owner, 200)).blob()
  assert.equal(jpeg.type, 'image/jpeg')
  assert.ok(
    (await request(file + '?thumbnail=true', owner, 200)).headers
      .get('cache-control')
      .includes('no-store'),
  )
  const shared = await upload(
    { ...review, visibility: 'PUBLIC' },
    [jpeg],
    200,
    row.id,
    [b, c],
  )
  assert.deepEqual(shared.images.slice(0, 2), [b, c])
  await request(file, owner, 404)
  const publicPath = 'public/reviews/' + shared.shareSlug + '/images/' + b
  const response = await request(publicPath, null, 200)
  assert.match(response.headers.get('cache-control'), /no-store/)
  await upload({ ...review, title: 'should roll back' }, [], 400, row.id, [a])
  await request(publicPath, null, 200)
  await upload(review, [], 200, row.id, [b])
  await request(publicPath, null, 404)
  const again = await upload(
    { ...review, visibility: 'PUBLIC' },
    [],
    200,
    row.id,
    [b],
  )
  await request(publicPath, null, 404)
  await request(path, owner, 204, { method: 'DELETE' })
  await request('public/reviews/' + again.shareSlug + '/images/' + b, null, 404)
  await request(path + '/images/' + b, owner, 404)
  console.log('photo lifecycle OK')
}
