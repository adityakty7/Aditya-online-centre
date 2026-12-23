// Build only. Never import this module from the Vite client.
import { database, service } from '../api/_firebase.js';
export const fields =
  'id titleEn titleHi descEn descHi category instructionsEn instructionsHi requiredDocs estimatedTimeEn estimatedTimeHi priceInr isActive documentRequirementsJson customFieldsJson'.split(
    ' ',
  );

export function serverBuild(env) {
  if (env.VERCEL_ENV !== 'production') return false;
  if (env.SEO_CATALOGUE_SOURCE && !['server', 'public'].includes(env.SEO_CATALOGUE_SOURCE))
    throw Error('Unknown catalogue source');
  if (env.SEO_CATALOGUE_SOURCE === 'public' && env.VITE_FIREBASE_APP_CHECK_SITE_KEY?.trim())
    throw Error('Use server catalogue with App Check');
  return env.SEO_CATALOGUE_SOURCE === 'server' || !!env.VITE_FIREBASE_APP_CHECK_SITE_KEY?.trim();
}

export async function activeServices(db) {
  const snap = await db
    .collection('services')
    .where('isActive', '==', true)
    .select(...fields)
    .get();
  if (snap.empty) throw Error('Empty catalogue');
  return snap.docs.map((doc) => {
    const row = doc.data();
    return Object.fromEntries(
      fields
        .filter((k) => Object.hasOwn(row, k))
        .map((k) => [k, row[k]])
        .concat([['documentId', doc.id]]),
    );
  });
}

export async function productionServices(config) {
  if (process.env.FIRESTORE_EMULATOR_HOST || config.firestoreDatabaseId !== database)
    throw Error('Production catalogue database mismatch');
  const sdk = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  let app;
  try {
    app = service(sdk);
    if (!app || app.options.projectId !== config.projectId) throw Error();
    return await activeServices(getFirestore(app, database));
  } catch {
    // Avoid printing credential parsing errors into deployment logs.
    throw Error(
      'Server catalogue unavailable. Check the production Firebase identity, database and read permissions.',
    );
  } finally {
    if (app) await sdk.deleteApp(app);
  }
}

// Use identical public projection and nested field filtering on both transports.
export function sanitizeService({ documentId, ...row }) {
  const service = Object.fromEntries(
    fields.filter((k) => Object.hasOwn(row, k)).map((k) => [k, row[k]]),
  );
  for (const [key, value] of Object.entries(service)) {
    if (key !== 'priceInr' && key !== 'isActive' && typeof value !== 'string')
      throw Error('Invalid catalogue field');
  }
  service.id ||= documentId;
  if (
    service.isActive !== true ||
    typeof service.titleEn !== 'string' ||
    !service.titleEn ||
    typeof service.titleHi !== 'string' ||
    !service.titleHi ||
    !Number.isFinite(service.priceInr) ||
    !/^[\w-]{1,128}$/.test(service.id) ||
    service.id !== documentId
  )
    throw Error('Invalid public catalogue record');
  for (const key of ['documentRequirementsJson', 'customFieldsJson']) {
    const list = JSON.parse(service[key] || '[]');
    service[key] = JSON.stringify(
      list.map((row) =>
        Object.fromEntries(
          Object.entries(row).filter(
            ([field, value]) =>
              (['string', 'number', 'boolean'].includes(typeof value) ||
                (field === 'allowedFormats' &&
                  Array.isArray(value) &&
                  value.every((v) => typeof v === 'string'))) &&
              [
                'id',
                'docId',
                'labelEn',
                'labelHi',
                'required',
                'type',
                'allowedFormats',
                'maxSizeKb',
                'instructionsEn',
                'instructionsHi',
              ].includes(field),
          ),
        ),
      ),
    );
  }
  return service;
}
