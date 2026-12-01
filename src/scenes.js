// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), handled here by `key`; index.js
// registers each with `gladys.onSceneAction`. Scene TRIGGERS are fired by the
// device, see src/devices/softener.js.
//
// Rules: fields arrive resolved; resolve the declared scalar `outputs`; throw to
// fail this action only; never fire a scene event as a consequence of an action.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { readSoftener } from './devices/softener.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the softener now and publish the states, without firing triggers.
  async refresh_data(gladys, { config }) {
    logger.info('Scene action refresh_data');
    const snapshot = await readSoftener(gladys, config, { emitEvents: false });
    return {
      salt_level: snapshot.salt_level ?? -1,
      treated_today: snapshot.treated_day ?? -1,
      status: ['ok', 'warning', 'error'][snapshot.status],
    };
  },
};
