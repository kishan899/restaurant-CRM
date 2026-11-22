const textField = (value, maxLength, required = false) => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (trimmed.length > maxLength || (required && !trimmed)) return null;
  return trimmed;
};

export const normalizeGuestAddress = body => {
  const label = textField(body.label, 40, true);
  const landmark = textField(body.landmark ?? '', 120);
  const houseFlat = textField(body.houseFlat, 80, true);
  const floor = textField(body.floor ?? '', 40);
  const buildingStreet = textField(body.buildingStreet, 120, true);
  const mapAddress = textField(body.mapAddress, 400, true);
  const area = textField(body.area, 100, true);
  const city = textField(body.city ?? '', 80);
  const state = textField(body.state ?? '', 80);
  const postalCode = textField(body.postalCode ?? '', 10);
  const latitude = body.latitude;
  const longitude = body.longitude;
  const line1 = [houseFlat, floor && `Floor ${floor}`, buildingStreet].filter(Boolean).join(', ');

  if ([label, landmark, houseFlat, floor, buildingStreet, mapAddress, area, city, state, postalCode].some(value => value === null)
    || line1.length > 160
    || !Number.isFinite(latitude) || !Number.isFinite(longitude)
    || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;

  return { label, line1, houseFlat, floor, buildingStreet, mapAddress, area, city, state, postalCode, landmark, latitude, longitude };
};
