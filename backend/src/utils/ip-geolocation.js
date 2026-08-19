function isPrivateIp(ip) {
  if (!ip) return true;
  if (ip === '::1' || ip === '127.0.0.1') return true;
  const normalized = ip.replace(/^::ffff:/, '');
  return (
    normalized.startsWith('10.')
    || normalized.startsWith('192.168.')
    || /^172\.(1[6-9]|2\d|3[01])\./.test(normalized)
    || normalized.startsWith('127.')
    || normalized === '0.0.0.0'
  );
}

export function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || null;
}

async function fetchGeo(url) {
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) return null;
  const data = await response.json();
  const latitude = Number(data.latitude);
  const longitude = Number(data.longitude);
  if (Number.isNaN(latitude) || Number.isNaN(longitude)) return null;
  return {
    latitude,
    longitude,
    city: data.city || null,
    region: data.region || null,
  };
}

export async function locateByIp(ip) {
  const base = 'https://get.geojs.io/v1/ip/geo';
  const url = isPrivateIp(ip) ? `${base}.json` : `${base}/${encodeURIComponent(ip)}.json`;
  try {
    return await fetchGeo(url);
  } catch {
    return null;
  }
}
