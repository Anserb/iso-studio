const releasesApi = 'https://api.github.com/repos/Anserb/iso-studio/releases?per_page=15';
const releaseBase = 'https://github.com/Anserb/iso-studio/releases/tag/';

export async function listReleases(request) {
  if (request.method !== 'GET') {
    return Response.json({ error: 'Method not allowed' }, { status: 405, headers: { Allow: 'GET' } });
  }
  try {
    const response = await fetch(releasesApi, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'Linux-Studio-Website' },
      signal: AbortSignal.timeout(6500),
      cf: { cacheEverything: true, cacheTtlByStatus: { 200: 300, '400-599': -1 } },
    });
    if (!response.ok) throw new Error('GitHub returned ' + response.status);
    const releases = (await response.json())
      .filter(release => !release.draft && typeof release.tag_name === 'string' && Number.isFinite(Date.parse(release.published_at)))
      .map(release => ({
        tag: release.tag_name,
        title: release.name || release.tag_name,
        published: release.published_at,
        prerelease: Boolean(release.prerelease),
        url: releaseBase + encodeURIComponent(release.tag_name),
      }))
      .sort((a, b) => Date.parse(b.published) - Date.parse(a.published));
    return Response.json({ releases }, { headers: { 'Cache-Control': 'public, max-age=60' } });
  } catch {
    return Response.json({ error: 'Releases unavailable' }, {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}
