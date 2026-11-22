const cache = new Map();
let lastRequestAt = 0;

export const parseReverseAddress = result => {
  const address = result?.address || {};
  const area = address.suburb || address.neighbourhood || address.quarter || address.city_district
    || address.residential || address.locality || address.village || address.town || address.city;
  const mapAddress = result?.display_name;
  if (!area || !mapAddress) return null;
  return {
    mapAddress: mapAddress.slice(0, 400),
    area: area.slice(0, 100),
    city: (address.city || address.town || address.village || '').slice(0, 80),
    state: (address.state || '').slice(0, 80),
    postalCode: (address.postcode || '').slice(0, 10),
  };
};

export const reverseGeocode = async (latitude, longitude) => {
  const key = `${latitude.toFixed(4)},${longitude.toFixed(4)}`;
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.address;
  if (Date.now() - lastRequestAt < 1100) throw Object.assign(new Error('Address lookup is busy'), { code: 'GEOCODER_BUSY' });
  lastRequestAt = Date.now();

  const query = new URLSearchParams({ lat: String(latitude), lon: String(longitude), format: 'jsonv2', addressdetails: '1', zoom: '18' });
  const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${query}`, {
    headers: { 'User-Agent': 'DineDesk/1.0 (restaurant delivery address selection)', 'Accept-Language': 'en' },
    signal: AbortSignal.timeout(8000),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Address lookup failed with status ${response.status}`);
  const address = parseReverseAddress(await response.json());
  if (cache.size >= 500) cache.delete(cache.keys().next().value);
  cache.set(key, { address, expiresAt: Date.now() + 24 * 60 * 60 * 1000 });
  return address;
};
