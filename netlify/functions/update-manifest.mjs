const SLUG_REGEX = /^[a-z0-9-]+$/;

const BASE_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
  'X-Content-Type-Options': 'nosniff',
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: BASE_HEADERS,
  });
}

function getEnv(key) {
  const fromNetlify =
    typeof globalThis.Netlify !== 'undefined' &&
    globalThis.Netlify?.env &&
    typeof globalThis.Netlify.env.get === 'function'
      ? globalThis.Netlify.env.get(key)
      : undefined;
  return (fromNetlify ?? process.env[key] ?? '').trim();
}

function extractSlug(req, context) {
  const url = new URL(req.url);
  const querySlug = url.searchParams.get('slug');
  if (querySlug) {
    return querySlug.trim();
  }

  if (context?.params?.slug && typeof context.params.slug === 'string') {
    return context.params.slug.trim();
  }

  const pathMatch = url.pathname.match(/^\/api\/update\/([^/]+)\/?$/);
  if (pathMatch && pathMatch[1]) {
    try {
      return decodeURIComponent(pathMatch[1]).trim();
    } catch {
      return '';
    }
  }

  return '';
}

export default async (req, context) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: BASE_HEADERS });
  }

  if (req.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const rawSlug = extractSlug(req, context);

  if (!rawSlug || rawSlug.length > 120 || !SLUG_REGEX.test(rawSlug)) {
    return jsonResponse({ error: 'Invalid app slug' }, 400);
  }

  const supabaseUrl = getEnv('VITE_SUPABASE_URL').replace(/\/+$/, '');
  const supabaseAnonKey = getEnv('VITE_SUPABASE_ANON_KEY');

  if (!supabaseUrl || !supabaseAnonKey || !supabaseUrl.startsWith('https://')) {
    return jsonResponse({ error: 'Update service is not configured' }, 503);
  }

  const supabaseHeaders = {
    apikey: supabaseAnonKey,
    Authorization: `Bearer ${supabaseAnonKey}`,
    Accept: 'application/json',
  };

  try {
    const appSelect = [
      'id',
      'slug',
      'title',
      'version',
      'version_code',
      'min_supported_version_code',
      'force_update',
      'file_format',
      'download_url',
      'sha256',
      'file_size',
      'updated_at',
    ].join(',');

    const appQueryUrl = `${supabaseUrl}/rest/v1/apps?slug=eq.${encodeURIComponent(
      rawSlug
    )}&select=${appSelect}&limit=1`;

    const appRes = await fetch(appQueryUrl, {
      method: 'GET',
      headers: supabaseHeaders,
    });

    if (!appRes.ok) {
      return jsonResponse({ error: 'Failed to query release registry' }, 502);
    }

    const apps = await appRes.json();
    if (!Array.isArray(apps) || apps.length === 0) {
      return jsonResponse({ error: 'App not found' }, 404);
    }

    const app = apps[0];

    let latestChangelog = '';
    try {
      const versionsQueryUrl = `${supabaseUrl}/rest/v1/app_versions?app_id=eq.${encodeURIComponent(
        app.id
      )}&select=changelog,version_code,released_at&order=version_code.desc,released_at.desc&limit=1`;

      const verRes = await fetch(versionsQueryUrl, {
        method: 'GET',
        headers: supabaseHeaders,
      });

      if (verRes.ok) {
        const versions = await verRes.json();
        if (Array.isArray(versions) && versions.length > 0 && typeof versions[0]?.changelog === 'string') {
          latestChangelog = versions[0].changelog;
        }
      }
    } catch {
      // Non-fatal: fall back to empty changelog string if app_versions query fails
    }

    const manifest = {
      slug: String(app.slug ?? rawSlug),
      name: String(app.title ?? ''),
      version: String(app.version ?? '1.0.0'),
      version_code: Number(app.version_code ?? 1),
      min_supported_version_code: Number(app.min_supported_version_code ?? 1),
      force_update: Boolean(app.force_update),
      file_type: String(app.file_format ?? 'apk'),
      download_url: String(app.download_url ?? ''),
      sha256: String(app.sha256 ?? ''),
      file_size: String(app.file_size ?? ''),
      changelog: latestChangelog,
      updated_at: String(app.updated_at ?? ''),
    };

    return jsonResponse(manifest, 200);
  } catch {
    return jsonResponse({ error: 'Internal server error' }, 500);
  }
};
