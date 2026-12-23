// Private standalone script. Never publish as a web app or share edit access.
// AOC_PAIR is a pull credential, not a decryption key.
const AOC_PAIR = '__PAIR__';
const AOC_ORIGIN = 'https://aditya-online-centre-jk87.vercel.app';
const TZ = 'Asia/Kolkata';

function requireOwner_() {
  if (
    Session.getEffectiveUser().getEmail().toLowerCase() !== 'adityakty77@gmail.com' ||
    !/^[a-f0-9]{64}$/.test(AOC_PAIR)
  )
    throw Error('Use the paired owner script.');
}
function post_(data) {
  const r = UrlFetchApp.fetch(AOC_ORIGIN + '/api/vault', {
    method: 'post',
    contentType: 'application/json',
    followRedirects: false,
    muteHttpExceptions: true,
    payload: JSON.stringify({ ...data, pair: AOC_PAIR }),
  });
  if (r.getResponseCode() !== 200)
    throw Error('AOC backup request failed (' + r.getResponseCode() + ').');
  return JSON.parse(r.getContentText());
}
function removeTimer() {
  requireOwner_();
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === 'backupNow')
    .forEach((t) => ScriptApp.deleteTrigger(t));
}
function install() {
  requireOwner_();
  removeTimer();
  ScriptApp.newTrigger('backupNow').timeBased().atHour(2).everyDays(1).inTimezone(TZ).create();
  backupNow();
}
function folder_() {
  const props = PropertiesService.getUserProperties();
  let id = props.getProperty('AOC_FOLDER');
  if (!id) {
    id = Drive.Files.create({
      name: 'AOC Private Backups',
      mimeType: 'application/vnd.google-apps.folder',
      appProperties: { aoc: 'folder1' },
    }).id;
    props.setProperty('AOC_FOLDER', id);
  }
  const f = Drive.Files.get(id, { fields: 'id,shared,trashed,ownedByMe,appProperties' });
  if (!f.ownedByMe || f.trashed || f.shared || f.appProperties.aoc !== 'folder1')
    throw Error('Private folder required.');
  return id;
}
function hash_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)
    .map((x) => ('0' + ((x + 256) % 256).toString(16)).slice(-2))
    .join('');
}
function save_(id, name, body, hash, kind, run) {
  if (hash_(body) !== hash) throw Error('Transfer mismatch');
  const f = Drive.Files.create(
    { name, parents: [id], appProperties: { aoc: 'v1', kind, run } },
    Utilities.newBlob(body, 'application/octet-stream', name),
    { fields: 'id' },
  );
  const result = Drive.Files.get(f.id, { fields: 'sha256Checksum,shared,ownedByMe' });
  if (!result.ownedByMe || result.shared || result.sha256Checksum !== hash)
    throw Error('Drive verification failed');
}
function prune_(id, now) {
  let pageToken;
  const files = [];
  do {
    const list = Drive.Files.list({
      q: "'" + id + "' in parents and trashed = false",
      pageSize: 100,
      fields: 'nextPageToken,files(id,ownedByMe,appProperties,createdTime,name,mimeType)',
      pageToken,
    });
    files.push(...(list.files || []));
    pageToken = list.nextPageToken;
  } while (pageToken);
  const keep = new Set();
  for (const f of files.sort((a, b) => b.createdTime.localeCompare(a.createdTime))) {
    const p = f.appProperties;
    if (!p || p.aoc !== 'v1' || p.kind !== 'complete' || !f.ownedByMe) continue;
    const d = new Date(f.createdTime),
      week = Utilities.formatDate(d, TZ, 'YYYY-ww');
    if (now - d < 28 * 86400000 && !keep.has(week) && keep.size < 8) {
      keep.add(week);
      keep.add(p.run);
    }
  }
  for (const f of files) {
    const p = f.appProperties;
    if (
      !p ||
      p.aoc !== 'v1' ||
      !f.ownedByMe ||
      !['complete', 'files', 'records'].includes(p.kind) ||
      f.mimeType !== 'application/octet-stream' ||
      !/^[a-f0-9]{32}$/.test(p.run) ||
      !f.name.endsWith('-' + p.run + '.aoc')
    )
      continue;
    if (now - new Date(f.createdTime) < 7 * 86400000) continue;
    if (p.kind !== 'files' && keep.has(p.run)) continue;
    Drive.Files.remove(f.id);
  }
}
function backupNow() {
  requireOwner_();
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) throw Error('Backup in progress');
  let run;
  try {
    const id = folder_(),
      now = new Date(),
      date = Utilities.formatDate(now, TZ, 'yyyy-MM-dd-HHmm');
    const start = post_({ action: 'start' });
    run = start.run;
    let previous = null;
    const parts = [];
    for (;;) {
      if (Date.now() - now.getTime() > 285000) throw Error('Time limit reached');
      const r = post_({ action: 'part', run, previous });
      const name = date + '-' + r.kind + '-' + r.index + '-' + run + '.aoc';
      save_(id, name, r.body, r.hash, r.kind, run);
      parts.push({ name, hash: r.hash, kind: r.kind });
      previous = r.last && !r.done ? null : r.hash;
      if (r.done) break;
    }
    const manifest = JSON.stringify({ version: 1, run, parts });
    save_(id, date + '-complete-' + run + '.aoc', manifest, hash_(manifest), 'complete', run);
    prune_(id, now);
    post_({ action: 'finish', run, previous });
    console.log('Drive checksums verified. Check AOC admin for status.');
  } catch (e) {
    if (run) {
      try {
        post_({ action: 'fail', run });
      } catch (ignored) {}
    }
    throw Error(
      'AOC backup failed. Check Drive capacity, pairing, execution time and quotas. Max two starts per IST day, 20 minutes apart.',
    );
  } finally {
    lock.releaseLock();
  }
}
