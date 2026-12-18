// Native Firestore backups stay in the project's Google Cloud location.
// No export of customer documents to the browser, Drive or a public bucket.
export async function schedule(app, database, enable) {
  const project = app.options.projectId;
  const { access_token } = await app.options.credential.getAccessToken();
  const url =
    'https://firestore.googleapis.com/v1/projects/' +
    project +
    '/databases/' +
    database +
    '/backupSchedules';
  const request = async (method, body) => {
    const response = await fetch(url, {
      method,
      headers: { Authorization: 'Bearer ' + access_token, 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw Error('schedule-' + response.status);
    return response.json();
  };
  const current = (await request('GET')).backupSchedules || [];
  const saved = current.find((x) => x.dailyRecurrence);
  const daily =
    saved || (enable && (await request('POST', { dailyRecurrence: {}, retention: '604800s' })));
  return { daily: !!daily, days: daily ? Number(daily.retention.replace(/s$/, '')) / 86400 : 0 };
}
