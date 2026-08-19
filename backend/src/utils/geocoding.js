export function hasValidCoordinates(latitude, longitude) {
  if (latitude == null || longitude == null) return false;
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return false;
  if (lat === 0 && lng === 0) return false;
  return true;
}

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

async function reverseGeocodeFrance(latitude, longitude) {
  const url = new URL('https://api-adresse.data.gouv.fr/reverse/');
  url.searchParams.set('lat', String(latitude));
  url.searchParams.set('lon', String(longitude));

  const response = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) return null;

  const data = await response.json();
  const feature = data.features?.[0];
  if (!feature?.properties) return null;

  const { city, citycode } = feature.properties;
  const neighborhood = extractNeighborhood(feature.properties);

  return {
    city: city || null,
    neighborhood,
    citycode: citycode || null,
  };
}

async function reverseGeocodeNominatim(latitude, longitude) {
  const url = new URL('https://nominatim.openstreetmap.org/reverse');
  url.searchParams.set('lat', String(latitude));
  url.searchParams.set('lon', String(longitude));
  url.searchParams.set('format', 'json');
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('accept-language', 'fr');

  const response = await fetch(url.toString(), {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'PetMatch/1.0 (ft_matcha)',
    },
  });

  if (!response.ok) return null;

  const data = await response.json();
  const address = data.address || {};

  return {
    city:
      address.city
      || address.town
      || address.village
      || address.municipality
      || address.locality
      || address.borough
      || address.state_district
      || address.county
      || null,
    neighborhood:
      address.suburb
      || address.neighbourhood
      || address.quarter
      || address.city_district
      || address.residential
      || null,
  };
}

export async function reverseGeocode(latitude, longitude) {
  try {
    const fr = await reverseGeocodeFrance(latitude, longitude);
    if (fr?.city) return fr;
  } catch {
    // fallback nominatim
  }

  try {
    const osm = await reverseGeocodeNominatim(latitude, longitude);
    if (osm?.city) return osm;
    return osm || { city: null, neighborhood: null };
  } catch {
    return { city: null, neighborhood: null };
  }
}
