// -----------------------------------------------------------------------------
// Local client of the BWT Perla REST API.
//
// The softener serves `http://<host>:8080/api/GetCurrentData` on the home
// network (the "API" option must be enabled in the device menu, firmware
// 2.02xx or later). The request is authenticated with HTTP Basic: user `user`,
// password = the login code of the device. Nothing leaves the local network.
// -----------------------------------------------------------------------------

const API_PORT = 8080;
const TIMEOUT_MS = 8000;

// Only a bare host name or IPv4 address: no scheme, path, port or
// credentials, so the configured value can never redirect the request.
const HOST_PATTERN = /^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?$/;

/** Failure reaching or reading the softener; `kind` tells the user what to fix. */
export class BwtError extends Error {
  constructor(kind, message) {
    super(message);
    this.name = 'BwtError';
    this.kind = kind; // 'config' | 'unreachable' | 'wrong_code' | 'api'
  }
}

// The device sends "YYYY-MM-DD HH:MM:SS" (local time, no zone), or an empty /
// invalid text when the event never happened.
function parseDate(text) {
  if (typeof text !== 'string' || text.trim() === '') {
    return null;
  }
  const date = new Date(text.replace(' ', 'T'));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

const num = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

/**
 * Turn the raw `GetCurrentData` document into a flat, typed snapshot.
 * Numbers the device omits are `null`.
 */
export function parseCurrentData(raw) {
  if (raw === null || typeof raw !== 'object') {
    throw new BwtError('api', 'Unexpected answer from the softener');
  }
  const errors = String(raw.ActiveErrorIDs ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
  const status = num(raw.ShowError);
  return {
    // 0 = ok, 1 = warning, 2 = error
    status: status === 1 || status === 2 ? status : 0,
    errors,
    firmware: raw.FirmwareVersion === undefined ? null : String(raw.FirmwareVersion),
    columns: num(raw.CapacityColumn2_ml_dH) === -1 ? 1 : 2,
    salt_level: num(raw.RegenerativLevel), // %
    salt_days: num(raw.RegenerativRemainingDays),
    salt_total_g: num(raw.RegenerativSinceSetup_g),
    flow_l_h: num(raw.CurrentFlowrate_l_h),
    treated_day: num(raw.WaterTreatedCurrentDay_l),
    treated_month: num(raw.WaterTreatedCurrentMonth_l),
    treated_year: num(raw.WaterTreatedCurrentYear_l),
    blended_total: num(raw.BlendedWaterSinceSetup_l),
    hardness_in_fh: num(raw.HardnessIN_fH),
    hardness_out_fh: num(raw.HardnessOUT_fH),
    regeneration_count: num(raw.RegenerationCountSinceSetup),
    last_regeneration: parseDate(raw.LastRegenerationColumn1),
    last_service: parseDate(raw.LastServiceTechnican),
    out_of_service: num(raw.OutOfService),
  };
}

/**
 * Read the current data of the softener.
 * @param {{ host: string, code: string }} config
 * @param {typeof fetch} [fetchImpl] injected by the tests (no network there)
 */
export async function fetchCurrentData(config, fetchImpl = fetch) {
  if (!HOST_PATTERN.test(config.host ?? '')) {
    throw new BwtError('config', 'The address of the softener is missing or invalid');
  }
  if (!config.code) {
    throw new BwtError('config', 'The login code of the softener is missing');
  }
  const auth = Buffer.from(`user:${config.code}`).toString('base64');
  let response;
  try {
    response = await fetchImpl(`http://${config.host}:${API_PORT}/api/GetCurrentData`, {
      headers: { Authorization: `Basic ${auth}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    // The message never carries the code (it is in the headers only).
    throw new BwtError('unreachable', `Softener ${config.host} unreachable`);
  }
  if (response.status === 404 || response.status === 401 || response.status === 403) {
    throw new BwtError('wrong_code', 'The softener refused the login code');
  }
  if (!response.ok) {
    throw new BwtError('api', `The softener answered HTTP ${response.status}`);
  }
  try {
    return parseCurrentData(JSON.parse(await response.text()));
  } catch (err) {
    throw err instanceof BwtError
      ? err
      : new BwtError('api', 'Unreadable answer from the softener');
  }
}
