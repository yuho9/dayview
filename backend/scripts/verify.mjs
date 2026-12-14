import { seedPortfolio, email as demoEmail } from '../../database/demo/seed.mjs'
import { checkImages } from './photos.mjs'
import { createHash, createHmac } from 'node:crypto'
const sha = (s) => createHash('sha256').update(s).digest('hex')
const expired = randomBytes(32).toString('base64url')
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import net from 'node:net'
import { randomBytes, randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import os from 'node:os'
process.chdir(fileURLToPath(new URL('../', import.meta.url)))
assert.equal(
  process.platform,
  'win32',
  'Use Windows with Java 21, Node 24 and MySQL 8.0.46 on PATH',
)
// Prevent ambient Spring overrides from redirecting tests to a developer database.
if (
  Object.keys(process.env).some((name) =>
    /^SPRING_(DATASOURCE|CONFIG|APPLICATION_JSON|PROFILES)/i.test(name),
  )
) {
  throw Error(
    'Use a clean shell without external Spring configuration overrides',
  )
}
const root = fs.realpathSync(os.tmpdir())
const dir = fs.mkdtempSync(path.join(root, 'dayview-test-'))
console.log('folder', path.basename(dir))
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const bin = (name, args, opts = {}) =>
  spawnSync(name, args, { windowsHide: true, encoding: 'utf8', ...opts })
async function port() {
  const srv = net.createServer()
  await new Promise((r) => srv.listen(0, '127.0.0.1', r))
  const p = srv.address().port
  await new Promise((r) => srv.close(r))
  return p
}
const dbPort = await port(),
  webPort = await port()
const mysqlArgs = [
  '--no-defaults',
  '--datadir=' + dir + '/data',
  '--mysqlx=OFF',
  '--bind-address=127.0.0.1',
  '--port=' + dbPort,
  '--log-error=' + dir + '/mysql.log',
  '--require-secure-transport=ON',
]
const env = {
  ...process.env,
  DAYVIEW_ISOLATED_TEST: 'false',
  JWT_SECRET: randomBytes(48).toString('base64'),
  DB_USERNAME: 'dayview_app',
  DB_PASSWORD: randomBytes(32).toString('hex'),
  DB_URL: 'jdbc:mysql://127.0.0.1:' + dbPort + '/dayview',
}
delete env.DAYVIEW_DEMO_PASSWORD
let db, app
const instances = []
const init = dir + '/setup.sql'
const user = "'dayview_app'@'127.0.0.1'"
const seed = ['01_schema', '02_seed', '03_sample_data', '05_review_images']
  .map(
    (n) =>
      fs
        .readFileSync('../database/' + n + '.sql', 'utf8')
        .replace(/^--.*$/gm, '')
        .split(';')
        .map((x) => x.trim().replace(/\s*\r?\n\s*/g, ' '))
        .filter(Boolean)
        .join(';\n') + ';',
  )
  .join('\n')
const grants =
  'GRANT SELECT, INSERT, UPDATE(revoked_at) ON dayview.refresh_sessions TO ' +
  user +
  ';\nGRANT SELECT, INSERT, UPDATE(nickname,updated_at) ON dayview.users TO ' +
  user +
  ';\nGRANT REFERENCES ON dayview.users TO ' +
  user +
  ';\n' +
  ['categories', 'emotion_tags', 'reviews', 'review_emotions', 'review_images']
    .map(
      (t, i) =>
        'GRANT SELECT' +
        (i === 2 || i === 4
          ? ', INSERT, UPDATE, DELETE'
          : i === 3
            ? ', INSERT, DELETE'
            : '') +
        ' ON dayview.' +
        t +
        ' TO ' +
        user +
        ';',
    )
    .join('\n')
const sql = (statement) =>
  bin(
    'mysql',
    [
      '--no-defaults',
      '--protocol=tcp',
      '-h127.0.0.1',
      '-P' + dbPort,
      '-udayview_app',
      '--ssl-mode=REQUIRED',
      '--default-character-set=utf8mb4',
      '-BN',
      'dayview',
    ],
    {
      timeout: 5000,
      input: statement,
      env: { ...process.env, MYSQL_PWD: env.DB_PASSWORD },
    },
  )
try {
  assert.equal(
    bin('mysqld', [...mysqlArgs, '--initialize']).status,
    0,
    'initialize',
  )
  fs.writeFileSync(
    init,
    seed +
      "\nINSERT INTO refresh_sessions(user_id,token_hash,created_at,expires_at) VALUES(1,'" +
      sha(expired) +
      "','2024-01-01','2024-01-08');" +
      '\nCREATE USER ' +
      user +
      " IDENTIFIED BY '" +
      env.DB_PASSWORD +
      "' REQUIRE SSL;\n" +
      grants +
      '\n',
  )
  db = spawn('mysqld', [...mysqlArgs, '--init-file=' + init], {
    windowsHide: true,
    stdio: 'ignore',
  })
  for (let i = 0; i < 40 && db.exitCode === null; i++) {
    await wait(400)
    if (sql('SELECT COUNT(*) FROM reviews').status === 0) break
  }
  fs.unlinkSync(init)
  const ready = sql('SELECT COUNT(*) FROM reviews')
  console.log(
    'db',
    ready.status,
    ready.stderr.match(/ERROR [0-9]+/)?.[0],
    ready.stdout.trim(),
  )
  assert.equal(ready.stdout.trim(), '8')

  assert.equal(sql('SELECT VERSION()').stdout.trim(), '8.0.46')
  assert.equal(sql('SELECT @@port').stdout.trim(), String(dbPort))
  // Run the full suite every time, even if a previous Gradle run skipped the MySQL tests.
  const grad = bin(
    'cmd.exe',
    [
      '/d',
      '/c',
      'gradlew.bat --console=plain --rerun-tasks build jacocoTestReport',
    ],
    { env: { ...env, DAYVIEW_ISOLATED_TEST: 'true' } },
  )
  console.log(
    grad.stdout
      .split('\n')
      .filter((line) => /FAILED|SUCCESSFUL/.test(line))
      .join('\n'),
  )
  assert.equal(grad.status, 0, 'See build/reports/tests/test')
  const reports = 'build/test-results/test'
  for (const file of fs
    .readdirSync(reports)
    .filter((f) => f.endsWith('.xml'))) {
    const xml = fs.readFileSync(path.join(reports, file), 'utf8')
    assert.match(xml.slice(0, 230), /skipped="0"/)
  }

  let log = ''
  const base = 'http://127.0.0.1:' + webPort + '/api/v1/'
  const args = [
    '-jar',
    'build/libs/dayview-0.1.0.jar',
    '--spring.profiles.active=dev',
    '--server.port=' + webPort,
  ]
  app = spawn('java', args, {
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  })
  instances.push(app)
  for (const stream of [app.stdout, app.stderr])
    stream.on('data', (c) => (log += c.toString()))
  for (
    let i = 0;
    i < 300 &&
    !log.includes('Started DayviewApplication') &&
    app.exitCode === null;
    i++
  )
    await wait(300)
  if (!log.includes('Started DayviewApplication')) {
    throw Error('app start')
  }
  const origin = 'http://127.0.0.1:5173',
    password = randomBytes(16).toString('hex') + 'aA1!'
  // HTTP checks count requests, not individual assertions.
  let total = 0
  const sensitive = [
    env.JWT_SECRET,
    env.DB_PASSWORD,
    password,
    expired,
    sha(expired),
  ]
  async function call(
    url,
    status = 200,
    { method = 'GET', body, jwt, headers = {} } = {},
  ) {
    const r = await fetch(base + url, {
      method,
      body: JSON.stringify(body),
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(jwt ? { Authorization: 'Bearer ' + jwt } : {}),
        ...headers,
      },
    })
    const text = await r.text()
    if (status && r.status !== status) {
      throw Error(
        method +
          ' ' +
          url.split('/')[0] +
          ' expected ' +
          status +
          ' received ' +
          r.status,
      )
    }
    assert.ok(
      !text.includes(password) &&
        !text.includes('passwordHash') &&
        !text.includes('$2') &&
        !text.includes('refreshToken') &&
        !text.includes('Exception'),
    )
    assert.ok(!r.headers.getSetCookie().some((c) => c.startsWith('JSESSIONID')))
    const json = text ? JSON.parse(text) : {}
    if (r.status === 204) assert.equal(text, '')
    if ([400, 401, 403, 404, 409].includes(r.status))
      assert.ok(json.error?.code && json.error.fields)
    total++
    return {
      status: r.status,
      headers: r.headers,
      cookies: r.headers.getSetCookie(),
      ...json,
    }
  }
  const csrf = await call('auth/csrf', 200, { headers: { Origin: origin } })
  const csCookie = csrf.cookies
    .find((c) => c.startsWith('XSRF-TOKEN='))
    ?.split(';')[0]
  assert.ok(csCookie && csrf.data.csrfToken)
  sensitive.push(csCookie, csrf.data.csrfToken)
  function auth(url, body, raw, status = 200) {
    return call('auth/' + url, status, {
      method: 'POST',
      body,
      headers: {
        Origin: origin,
        'X-XSRF-TOKEN': csrf.data.csrfToken,
        Cookie: csCookie + (raw ? '; dayview_refresh=' + raw : ''),
      },
    })
  }
  function tokens(r) {
    const cookie = r.cookies.find((c) => c.startsWith('dayview_refresh='))
    assert.ok(
      cookie &&
        [
          'HttpOnly',
          'SameSite=Strict',
          'Path=/api/v1/auth',
          'Max-Age=604800',
        ].every((t) => cookie.includes(t)),
    )
    const raw = cookie.split(';')[0].split('=')[1],
      jwt = r.data.accessToken
    assert.ok(
      raw.length === 43 &&
        jwt &&
        r.data.tokenType === 'Bearer' &&
        r.data.expiresIn === 900,
    )
    sensitive.push(raw, jwt, sha(raw))
    assert.ok(
      sql(
        "select count(*) from refresh_sessions where token_hash='" +
          sha(raw) +
          "' and revoked_at is null and timestampdiff(second,created_at,expires_at)=604800",
      ).stdout.trim() === '1',
    )
    return { raw, jwt }
  }
  for (const u of [
    'reviews',
    'reviews/summary',
    'reviews/calendar?month=2026-12',
    'categories',
    'emotions',
    'users/me',
  ])
    await call(u, 401)
  const a = { email: 'seven-a@example.invalid', password },
    b = { email: 'seven-b@example.invalid', password }
  for (const [login, nickname] of [
    [a, 'seven-a'],
    [b, 'seven-b'],
  ])
    await call('auth/signup', 201, {
      method: 'POST',
      body: { ...login, nickname },
      headers: { Origin: origin },
    })
  const invalid = await auth(
    'login',
    { ...a, password: password + 'x' },
    null,
    401,
  )
  assert.deepEqual(
    invalid.error,
    (await auth('login', { ...a, email: 'none@example.invalid' }, null, 401))
      .error,
  )
  const A = tokens(
      await auth('login', { ...a, email: ' seven-a@EXAMPLE.invalid ' }),
    ),
    B = tokens(await auth('login', b))
  console.log('login+hash ok')
  const me = (await call('users/me', 200, A)).data
  assert.equal(me.nickname, 'seven-a')
  assert.ok((await call('users/me', 200, B)).data.id !== me.id)
  console.log('jwt ok')
  const patch = (body, status = 200) =>
    call('users/me', status, { ...A, method: 'PATCH', body })
  await patch({ nickname: 'seven-b' }, 409)
  await patch({ nickname: '  ' }, 400)
  await patch({ nickname: 'unsafe', userId: 2 }, 400)
  assert.equal(
    (await patch({ nickname: ' renamed ' })).data.nickname,
    'renamed',
  )
  assert.equal((await call('users/me', 200, B)).data.nickname, 'seven-b')
  assert.equal((await call('users/me', 200, A)).data.nickname, 'renamed')
  for (const path of ['categories', 'emotions']) await call(path, 200, A)
  for (const u of [A, B])
    assert.deepEqual((await call('reviews/summary', 200, u)).data, {
      totalCount: 0,
      averageRating: null,
    })
  const req = {
    title: 'summer',
    content: null,
    experiencedDate: '2026-12-12',
    experiencedTime: null,
    visibility: 'PRIVATE',
    rating: 5,
    categoryId: 1,
    emotionIds: [1, 2],
  }
  const save = (opts, body, status = 201) =>
    call('reviews', status, {
      ...opts,
      method: 'POST',
      body,
      headers: { 'X-User-Id': '1' },
    })
  const first = (await save(A, req)).data,
    second = (
      await save(B, { ...req, rating: 3, experiencedDate: '2026-12-13' })
    ).data
  await save(A, { ...req, userId: 1 }, 400)
  await save(B, { ...req, rating: 6 }, 400)
  for (const [owner, own, other] of [
    [A, first, second],
    [B, second, first],
  ]) {
    const result = await call(
      'reviews?keyword=summer&categoryId=1&emotionIds=1,2&from=2026-12-01&to=2026-12-31&visibility=PRIVATE&size=1&userId=1',
      200,
      owner,
    )
    assert.equal(result.data.totalElements, 1)
    assert.equal(result.data.items[0].id, own.id)
    assert.equal(
      (await call('reviews?page=1&size=1', 200, owner)).data.items.length,
      0,
    )
    assert.equal((await call('reviews/' + own.id, 200, owner)).data.id, own.id)
    assert.deepEqual((await call('reviews/summary', 200, owner)).data, {
      totalCount: 1,
      averageRating: own.rating,
    })
    assert.deepEqual(
      (await call('reviews/calendar?month=2026-12', 200, owner)).data,
      [{ date: own.experiencedDate, count: 1 }],
    )
    for (const method of ['GET', 'PUT', 'DELETE'])
      await call('reviews/' + other.id, 404, {
        ...owner,
        method,
        body: method === 'PUT' ? req : undefined,
        headers: { 'X-User-Id': '1' },
      })
  }
  const reviewPath = 'reviews/' + first.id
  const updated = (
    await call(reviewPath, 200, {
      ...A,
      method: 'PUT',
      body: { ...req, title: 'update', rating: 4, emotionIds: [2, 3] },
    })
  ).data
  assert.deepEqual(
    updated.emotions.map((e) => e.id),
    [2, 3],
  )
  assert.equal(
    (await call('reviews?rating=4&keyword=update', 200, A)).data.totalElements,
    1,
  )
  await call(reviewPath, 204, { ...A, method: 'DELETE' })
  await call(reviewPath, 404, A)
  assert.equal((await call('reviews', 200, B)).data.totalElements, 1)
  console.log('ownership ok')

  const pub = {
    ...req,
    visibility: 'PUBLIC',
    experiencedTime: '12:34',
    content: 'text',
  }
  for (const ext of [
    { emotionIds: [1, 1] },
    { emotionIds: [10000] },
    { shareSlug: 'test' },
  ])
    await save(A, { ...pub, ...ext }, 400)
  const shared = (slug, status = 200) => call('public/reviews/' + slug, status)
  const direct = (await save(A, { ...pub, emotionIds: [] })).data
  assert.deepEqual((await shared(direct.shareSlug)).data.emotions, [])
  const priv = (await save(A, { ...req, visibility: undefined })).data
  assert.ok(priv.shareSlug === null && priv.visibility === 'PRIVATE')
  const p = 'reviews/' + priv.id
  const put = async (body, status = 200, who = A) =>
    (await call(p, status, { ...who, method: 'PUT', body })).data
  await put(pub, 404, B)
  await put({ ...pub, shareSlug: 'x' }, 400)
  await put({ ...pub, userId: 1 }, 400)
  const [one, two] = await Promise.all([
    put(pub),
    put({ ...pub, title: 'second' }),
  ])
  const slug = one.shareSlug
  assert.ok(slug && slug === two.shareSlug)
  assert.ok((await put(pub)).shareSlug === slug)
  await call(p, 401)
  await call(p, 404, B)
  await call(p, 404, { ...B, method: 'DELETE' })
  await put(req, 404, B)
  const view = await shared(slug)
  assert.deepEqual(Object.keys(view.data).sort(), [
    'category',
    'content',
    'emotions',
    'experiencedDate',
    'rating',
    'title',
  ])
  assert.equal(view.data.emotions.length, 2)
  assert.equal(view.headers.get('cache-control'), 'no-store')
  assert.match(view.headers.get('x-robots-tag'), /noindex/)
  const missing = await shared('invalid', 404)
  assert.equal(missing.headers.get('cache-control'), 'no-store')
  assert.ok((await put(req)).shareSlug === null)
  assert.deepEqual((await shared(slug, 404)).error, missing.error)
  let fresh = (await put(pub)).shareSlug
  assert.ok(fresh !== slug)
  await shared(slug, 404)
  for (let i = 0; i < 5; i++) {
    const [, other] = await Promise.all([
      put({ ...req, title: 'off', emotionIds: [3] }),
      put({ ...pub, title: 'on' }),
    ])
    const last = (await call(p, 200, A)).data
    await shared(fresh, 404)
    if (last.visibility === 'PUBLIC') {
      assert.ok(
        last.shareSlug === other.shareSlug &&
          last.title === 'on' &&
          last.emotions.length === 2,
      )
      await shared(last.shareSlug)
    } else {
      assert.ok(
        last.shareSlug === null &&
          last.title === 'off' &&
          last.emotions[0].id === 3,
      )
      await shared(other.shareSlug, 404)
    }
    fresh = (await put(pub)).shareSlug
  }
  await call(p, 204, { ...A, method: 'DELETE' })
  await shared(fresh, 404)
  console.log('public regression OK', total)

  const [head, body, sig] = A.jwt.split('.')
  const claims = JSON.parse(Buffer.from(body, 'base64url'))
  assert.equal(claims.sub, String(me.id))
  assert.equal(claims.exp - claims.iat, 900)
  await call('users/me', 401, {
    jwt: head + '.' + body + '.' + (sig[0] === 'A' ? 'B' : 'A') + sig.slice(1),
  })
  const encode = (v) => Buffer.from(JSON.stringify(v)).toString('base64url')
  for (const change of [
    { exp: claims.iat - 5, iat: claims.iat - 905 },
    { exp: undefined },
    { iss: 'wrong' },
    { aud: ['wrong'] },
    { sub: '0' },
    { iat: claims.iat + 100 },
    { alg: 'HS384' },
  ]) {
    const data =
      encode({ alg: change.alg ?? 'HS256', typ: 'JWT' }) +
      '.' +
      encode({ ...claims, ...change })
    const signed =
      data +
      '.' +
      createHmac(
        change.alg ? 'sha384' : 'sha256',
        Buffer.from(env.JWT_SECRET, 'base64'),
      )
        .update(data)
        .digest('base64url')
    sensitive.push(signed)
    await call('users/me', 401, { jwt: signed })
  }
  console.log('jwt invalid ok')
  const preflight = await call('users/me', 200, {
    method: 'OPTIONS',
    headers: {
      Origin: origin,
      'Access-Control-Request-Method': 'PATCH',
      'Access-Control-Request-Headers':
        'Authorization,Content-Type,X-XSRF-TOKEN',
    },
  })
  assert.equal(preflight.headers.get('access-control-allow-origin'), origin)
  assert.equal(
    preflight.headers.get('access-control-allow-credentials'),
    'true',
  )
  for (const headers of [
    { Origin: origin },
    {
      Origin: 'https://untrusted.invalid',
      'X-XSRF-TOKEN': csrf.data.csrfToken,
    },
  ]) {
    await call('auth/refresh', 403, {
      method: 'POST',
      headers: { ...headers, Cookie: csCookie + '; dayview_refresh=' + A.raw },
    })
  }
  await auth('refresh', undefined, undefined, 401)
  await auth('refresh', undefined, expired, 401)
  const rotations = await Promise.all(
    [1, 2, 3].map(() => auth('refresh', undefined, A.raw, 0)),
  )
  assert.deepEqual(rotations.map((r) => r.status).sort(), [200, 401, 401])
  const next = tokens(rotations.find((r) => r.status === 200))
  assert.ok(next.jwt !== A.jwt && next.raw !== A.raw)
  await auth('refresh', undefined, A.raw, 401)
  assert.equal((await call('users/me', 200, next)).data.id, me.id)
  const loggedOut = await auth('logout', undefined, next.raw, 204)
  assert.ok(
    loggedOut.cookies.some(
      (c) => c.startsWith('dayview_refresh=;') && c.includes('Max-Age=0'),
    ),
  )
  await auth('refresh', undefined, next.raw, 401)
  await call('users/me', 200, next)
  await auth('logout', undefined, next.raw, 204)
  assert.ok(
    !sensitive.some((v) => log.includes(v)) &&
      !/\$2[aby]\$\d\d\$|Using generated security password/.test(log),
    'sensitive log',
  )
  console.log('security ok', total)
  await checkImages(base, A.jwt, B.jwt, req)
  const demo = process.argv.includes('--demo')
  const demoPassword = demo ? process.env.DAYVIEW_DEMO_PASSWORD : password
  if (!demoPassword) throw Error('Set DAYVIEW_DEMO_PASSWORD for --demo')
  const signup = {
    email: demoEmail,
    password: demoPassword,
    nickname: '데이지',
  }
  await call('auth/signup', 201, {
    method: 'POST',
    body: signup,
    headers: { Origin: origin },
  })
  const portfolio = tokens(
    await auth('login', { email: demoEmail, password: demoPassword }),
  )
  await seedPortfolio(base, portfolio.jwt)
  await seedPortfolio(base, portfolio.jwt)
  if (demo) {
    console.log(
      'Isolated portfolio API on port',
      webPort,
      '- press Enter to stop and clean up',
    )
    await new Promise((resolve) => {
      process.stdin.once('data', resolve)
      process.stdin.once('end', resolve)
      process.once('SIGINT', resolve)
    })
    process.stdin.pause()
  }
} catch (error) {
  console.error(
    'Verification failed',
    error.code ?? '',
    error.name,
    error.stack?.split('\n').find((line) => line.includes('verify.mjs:')),
  )
  process.exitCode = 1
} finally {
  for (const child of [...instances, db]) {
    if (child?.pid && child.exitCode === null) {
      // On Windows mysqld can spawn a second server process. Stop the isolated tree.
      bin('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'])
      await Promise.race([
        new Promise((resolve) => child.once('exit', resolve)),
        wait(3000),
      ])
    }
  }
  if (
    path.dirname(dir) !== root ||
    !path.basename(dir).startsWith('dayview-test-') ||
    fs.lstatSync(dir).isSymbolicLink() ||
    fs.realpathSync(dir) !== dir
  )
    throw Error('unexpected temporary directory')
  await fs.promises.rm(dir, {
    recursive: true,
    force: true,
    maxRetries: 3,
    retryDelay: 250,
  })
}
