import { reauthenticateWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { auth } from '../firebase';

// In-memory token cache (never stored in localStorage/sessionStorage per security guidelines)
let inMemoryDriveToken: string | null = null;

export function setCachedDriveToken(token: string | null) {
  inMemoryDriveToken = token;
}

export function getCachedDriveToken(): string | null {
  return inMemoryDriveToken;
}

export interface DriveUploadResult {
  id: string;
  name: string;
  webViewLink?: string;
  webContentLink?: string;
  size?: string;
}

/**
 * Obtains a fresh or cached Google OAuth access token with Google Drive scope.
 * Uses a dedicated provider instance so regular customer Google Sign-In never requests Drive scope.
 */
export async function getDriveAccessToken(): Promise<string> {
  if (inMemoryDriveToken) {
    return inMemoryDriveToken;
  }

  const driveProvider = new GoogleAuthProvider();
  driveProvider.addScope('https://www.googleapis.com/auth/drive.file');

  // Request token interactively via dedicated Google Drive provider
  if (!auth.currentUser) throw Error('Sign in again');
  const result = await reauthenticateWithPopup(auth.currentUser, driveProvider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const token = credential?.accessToken;

  if (!token) {
    throw new Error('Could not retrieve Google Drive OAuth access token from authentication result.');
  }

  inMemoryDriveToken = token;
  return token;
}

/**
 * Uploads the generated project zip archive to the user's Google Drive.
 * Uses the Google Drive v3 multipart upload endpoint.
 */
export async function uploadProjectArchiveToGoogleDrive(
  tokenOverride?: string,
  onProgress?: (statusText: string) => void,
): Promise<DriveUploadResult> {
  onProgress?.('Fetching project ZIP archive...');

  const token = tokenOverride || (await getDriveAccessToken());
  const zipBlob = await sourceArchive();
  // 3. Prepare multipart/related payload for Google Drive API
  onProgress?.('Uploading to Google Drive...');
  const metadata = {
    name: `aditya-online-center-backup-${new Date().toISOString().slice(0, 10)}.zip`,
    description:
      'Complete project source code and assets archive for Aditya Online Center, Kateya, Bihar.',
    mimeType: 'application/zip',
  };

  const boundary = '-------314159265358979323846';
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const metadataPart =
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    delimiter +
    'Content-Type: application/zip\r\n' +
    'Content-Transfer-Encoding: binary\r\n\r\n';

  const metadataBlob = new Blob([metadataPart], { type: 'text/plain' });
  const closeBlob = new Blob([closeDelimiter], { type: 'text/plain' });

  const multipartBody = new Blob([metadataBlob, zipBlob, closeBlob], {
    type: `multipart/related; boundary=${boundary}`,
  });

  const uploadResponse = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,webContentLink,size',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: multipartBody,
    },
  );

  if (!uploadResponse.ok) {
    inMemoryDriveToken = null;
    const errorJson = await uploadResponse.json().catch(() => ({}));
    const message =
      errorJson?.error?.message || `Upload failed with HTTP status ${uploadResponse.status}`;
    throw new Error(`Google Drive API error: ${message}`);
  }

  const result = (await uploadResponse.json()) as DriveUploadResult;
  onProgress?.('Upload complete!');
  return result;
}

export async function sourceArchive() {
  const user = auth.currentUser;
  if (!user?.emailVerified) throw Error('Sign in as owner');
  const token = await user.getIdToken(),
    chunks: ArrayBuffer[] = [];
  let parts = 1,
    hash = '';
  for (let part = 0; part < parts; part++) {
    const r = await fetch('/api/archive', {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ part }),
    });
    if (!r.ok || user !== auth.currentUser)
      throw Error('Archive unavailable. Sign in as owner and retry.');
    const digest = r.headers.get('X-Archive-Hash') || '';
    if (part && hash !== digest) throw Error('Release changed. Retry.');
    hash = digest;
    parts = Number(r.headers.get('X-Archive-Parts'));
    if (!Number.isSafeInteger(parts) || parts < 1 || parts > 50) throw Error('Invalid archive');
    chunks.push(await r.arrayBuffer());
  }
  const blob = new Blob(chunks, { type: 'application/zip' });
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()));
  if (Array.from(bytes, (n) => n.toString(16).padStart(2, '0')).join('') !== hash)
    throw Error('Download failed integrity check');
  return blob;
}
