// -----------------------------------------------------------------------------
// Device type: BWT PERLA SOFTENER.
//
// One device per integration (the configured softener), read by polling its
// local REST API. Besides the sensor states, a read fires the scene triggers
// declared in the manifest, on TRANSITIONS only: a regeneration happened, the
// salt ran low, the status changed.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { fetchCurrentData } from '../bwt.js';
import { MESSAGES, messageForError } from '../messages.js';

const DEVICE_TYPE = 'softener';
const logger = createLogger({ name: DEVICE_TYPE });

// The unique id the platform gives the device: the API exposes no serial, and
// a softener is configured one per integration, so the id is fixed. It must
// never change (Gladys keys history, scenes and dashboards on it), which also
// lets the user change the IP address without losing anything.
const PLATFORM_DEVICE_ID = 'perla';

export const FEATURE = {
  STATUS: 'status',
  SALT_LEVEL: 'salt-level',
  SALT_DAYS: 'salt-days',
  FLOW: 'flow',
  TREATED_DAY: 'treated-day',
  TREATED_MONTH: 'treated-month',
  TREATED_YEAR: 'treated-year',
  BLENDED_TOTAL: 'blended-total',
  HARDNESS_IN: 'hardness-in',
  HARDNESS_OUT: 'hardness-out',
  REGENERATIONS: 'regenerations',
};

export const TRIGGER = {
  REGENERATION: 'regeneration_done',
  SALT_LOW: 'salt_low',
  STATUS_CHANGED: 'status_changed',
};

// Below this level (%) the salt is "low".
export const SALT_LOW_PERCENT = 15;

export const STATUS_NAMES = ['ok', 'warning', 'error'];

const MAX_LITERS = 100_000_000;

const volume = (key, name) => ({
  key,
  name,
  category: DEVICE_FEATURE_CATEGORIES.VOLUME_SENSOR,
  type: DEVICE_FEATURE_TYPES.VOLUME_SENSOR.INTEGER,
  unit: DEVICE_FEATURE_UNITS.LITER,
  min: 0,
  max: MAX_LITERS,
});

const generic = (key, name, max, unit) => ({
  key,
  name,
  category: DEVICE_FEATURE_CATEGORIES.UNKNOWN,
  type: DEVICE_FEATURE_TYPES.UNKNOWN.UNKNOWN,
  ...(unit ? { unit } : {}),
  min: 0,
  max,
});

const FEATURES = [
  generic(FEATURE.STATUS, 'Status (0 ok, 1 warning, 2 error)', 2),
  {
    key: FEATURE.SALT_LEVEL,
    name: 'Salt level',
    category: DEVICE_FEATURE_CATEGORIES.LEVEL_SENSOR,
    type: DEVICE_FEATURE_TYPES.LEVEL_SENSOR.LIQUID_LEVEL_PERCENT,
    unit: DEVICE_FEATURE_UNITS.PERCENT,
    min: 0,
    max: 100,
  },
  {
    key: FEATURE.SALT_DAYS,
    name: 'Salt remaining days',
    category: DEVICE_FEATURE_CATEGORIES.DURATION,
    type: DEVICE_FEATURE_TYPES.DURATION.INTEGER,
    unit: DEVICE_FEATURE_UNITS.DAYS,
    min: 0,
    max: 3650,
  },
  {
    key: FEATURE.FLOW,
    name: 'Flow rate',
    category: DEVICE_FEATURE_CATEGORIES.SPEED_SENSOR,
    type: DEVICE_FEATURE_TYPES.SPEED_SENSOR.DECIMAL,
    unit: DEVICE_FEATURE_UNITS.CUBIC_METER_PER_HOUR,
    min: 0,
    max: 100,
  },
  volume(FEATURE.TREATED_DAY, 'Treated water today'),
  volume(FEATURE.TREATED_MONTH, 'Treated water this month'),
  volume(FEATURE.TREATED_YEAR, 'Treated water this year'),
  volume(FEATURE.BLENDED_TOTAL, 'Blended water since setup'),
  generic(FEATURE.HARDNESS_IN, 'Inlet hardness (°fH)', 200),
  generic(FEATURE.HARDNESS_OUT, 'Outlet hardness (°fH)', 200),
  generic(FEATURE.REGENERATIONS, 'Regenerations since setup', 1_000_000),
];

// What the previous successful read said, to detect transitions. null until the
// first read: a restart never fires a trigger for a state that already existed.
let baseline = null;
// Last snapshot read, shared with the dashboard widget.
let lastSnapshot = null;

/** Reset the in-memory state (tests). */
export function resetSoftenerState() {
  baseline = null;
  lastSnapshot = null;
}

export const getLastSnapshot = () => lastSnapshot;

function toStates(ids, snapshot) {
  const values = {
    [FEATURE.STATUS]: snapshot.status,
    [FEATURE.SALT_LEVEL]: snapshot.salt_level,
    [FEATURE.SALT_DAYS]: snapshot.salt_days,
    // The device reports l/h, Gladys' unit is m³/h.
    [FEATURE.FLOW]: snapshot.flow_l_h === null ? null : snapshot.flow_l_h / 1000,
    [FEATURE.TREATED_DAY]: snapshot.treated_day,
    [FEATURE.TREATED_MONTH]: snapshot.treated_month,
    [FEATURE.TREATED_YEAR]: snapshot.treated_year,
    [FEATURE.BLENDED_TOTAL]: snapshot.blended_total,
    [FEATURE.HARDNESS_IN]: snapshot.hardness_in_fh,
    [FEATURE.HARDNESS_OUT]: snapshot.hardness_out_fh,
    [FEATURE.REGENERATIONS]: snapshot.regeneration_count,
  };
  return Object.entries(values)
    .filter(([, state]) => state !== null)
    .map(([key, state]) => ({ device_feature_external_id: ids.feature(key), state }));
}

async function fireTriggers(gladys, snapshot) {
  const device = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  const previous = baseline;
  baseline = snapshot;
  if (previous === null) {
    return;
  }
  if (
    snapshot.regeneration_count !== null &&
    previous.regeneration_count !== null &&
    snapshot.regeneration_count > previous.regeneration_count
  ) {
    await gladys.publishSceneEvent(TRIGGER.REGENERATION, {
      device,
      count: snapshot.regeneration_count,
      salt_level: snapshot.salt_level,
    });
  }
  const isLow = (s) => s.salt_level !== null && s.salt_level < SALT_LOW_PERCENT;
  if (isLow(snapshot) && !isLow(previous)) {
    await gladys.publishSceneEvent(TRIGGER.SALT_LOW, {
      device,
      salt_level: snapshot.salt_level,
      days: snapshot.salt_days,
    });
  }
  if (snapshot.status !== previous.status) {
    await gladys.publishSceneEvent(TRIGGER.STATUS_CHANGED, {
      device,
      status: STATUS_NAMES[snapshot.status],
      errors: snapshot.errors.join(','),
    });
  }
}

/**
 * Read the softener and publish the states.
 * `emitEvents` is true for the scheduled poll only: a scene action must never
 * fire a scene event as a consequence (a scene bound to it would loop).
 */
export async function readSoftener(gladys, config, { emitEvents }) {
  const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
  let snapshot;
  try {
    snapshot = await fetchCurrentData(config);
  } catch (err) {
    await gladys.setConnectionStatus(false, messageForError(err)).catch(() => {});
    throw err;
  }
  lastSnapshot = snapshot;
  await gladys.publishChangedStates(toStates(ids, snapshot), {
    heartbeat: 30 * 60 * 1000,
  });
  await gladys.setConnectionStatus(true, MESSAGES.connected).catch(() => {});
  if (emitEvents) {
    await fireTriggers(gladys, snapshot);
  }
  return snapshot;
}

export const softener = {
  key: DEVICE_TYPE,

  // Scene triggers this device fires (checked against the manifest by the tests).
  sceneTriggers: Object.values(TRIGGER),

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return {
      name: 'BWT Perla',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: FEATURES.map(({ key, ...feature }) => ({
        ...feature,
        external_id: ids.feature(key),
        read_only: true,
        has_feedback: false,
        keep_history: true,
      })),
    };
  },

  async onPoll(gladys, config) {
    try {
      await readSoftener(gladys, config, { emitEvents: true });
    } catch (err) {
      logger.warn(`Read failed: ${err.message}`);
      throw err;
    }
  },

  // `test_connection` manifest action: a button in the Configuration screen.
  actions: {
    async test_connection(gladys, { config }) {
      try {
        await readSoftener(gladys, config, { emitEvents: false });
        return MESSAGES.connected;
      } catch (err) {
        return messageForError(err);
      }
    },
  },
};
