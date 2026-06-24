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
  const neighborhood =
    props.name && props.name !== city
      ? props.name
      : props.street || null;

  return { city, neighborhood };
}
