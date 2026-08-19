export function stripHouseNumber(value) {
  if (!value) return null;
  const trimmed = value.trim();
  const withoutNumber = trimmed.replace(/^\d+(?:\s*(?:bis|ter|quater|a|b))?\s+/i, '').trim();
  return withoutNumber || trimmed;
}

function extractNeighborhood(props) {
  if (!props) return null;
  if (props.street) return props.street.trim();
  const fromName = props.name && props.name !== props.city ? props.name : null;
  return stripHouseNumber(fromName);
}

export async function forwardGeocode(query) {
  const trimmed = query?.trim();
  if (!trimmed) {
    return { latitude: null, longitude: null, city: null, neighborhood: null };
  }

  const url = new URL('https://api-adresse.data.gouv.fr/search/');
  url.searchParams.set('q', trimmed);
  url.searchParams.set('limit', '1');

  const response = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    return { latitude: null, longitude: null, city: null, neighborhood: null };
  }

  const data = await response.json();
  const feature = data.features?.[0];
  if (!feature) {
    return { latitude: null, longitude: null, city: null, neighborhood: null };
  }

  const [longitude, latitude] = feature.geometry.coordinates;
  const props = feature.properties;
  const city = props.city || null;
  const neighborhood = extractNeighborhood(props);

  return { latitude, longitude, city, neighborhood };
}

export async function reverseGeocode(latitude, longitude) {
  const url = new URL('https://api-adresse.data.gouv.fr/reverse/');
  url.searchParams.set('lat', String(latitude));
  url.searchParams.set('lon', String(longitude));

  const response = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    return { city: null, neighborhood: null };
  }

  const data = await response.json();
  const props = data.features?.[0]?.properties;
  if (!props) {
    return { city: null, neighborhood: null };
  }

  const city = props.city || null;
  const neighborhood = extractNeighborhood(props);

  return { city, neighborhood };
}
