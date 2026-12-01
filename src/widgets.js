// -----------------------------------------------------------------------------
// Dashboard widget `softener_status`: the essentials of the softener. Live
// tiles follow the published states; the status rows come from the last read.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_UNITS,
  WIDGET_COLORS,
} from '@gladysassistant/integration-sdk';
import {
  FEATURE,
  SALT_LOW_PERCENT,
  getLastSnapshot,
  readSoftener,
  softener,
} from './devices/softener.js';
import { MESSAGES, messageForError } from './messages.js';

const logger = createLogger({ name: 'widgets' });

export const SOFTENER_WIDGET = 'softener_status';
const ACTIONS = { REFRESH: 'refresh' };

const L = (en, fr, de, es) => ({ en, fr, de, es });

const STATUS = [
  { value: L('OK', 'OK', 'OK', 'OK'), color: WIDGET_COLORS.SUCCESS },
  { value: L('Warning', 'Avertissement', 'Warnung', 'Aviso'), color: WIDGET_COLORS.WARNING },
  { value: L('Error', 'Erreur', 'Fehler', 'Error'), color: WIDGET_COLORS.DANGER },
];

const featureId = (gladys, config, key) =>
  softener.buildDevice(gladys, config).features.find((f) => f.external_id.endsWith(`:${key}`))
    .external_id;

export const WIDGETS = {
  [SOFTENER_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${SOFTENER_WIDGET}`);
      const snapshot = getLastSnapshot();
      const components = [
        {
          type: 'gauge',
          label: L('Salt level', 'Niveau de sel', 'Salzstand', 'Nivel de sal'),
          unit: DEVICE_FEATURE_UNITS.PERCENT,
          device_feature: featureId(gladys, config, FEATURE.SALT_LEVEL),
        },
        {
          type: 'value',
          label: L(
            'Water treated today',
            "Eau traitée aujourd'hui",
            'Heute behandeltes Wasser',
            'Agua tratada hoy',
          ),
          icon: 'droplet',
          device_feature: featureId(gladys, config, FEATURE.TREATED_DAY),
        },
      ];
      if (snapshot) {
        const low = snapshot.salt_level !== null && snapshot.salt_level < SALT_LOW_PERCENT;
        components.push({
          type: 'status',
          items: [
            {
              label: L('Status', 'État', 'Status', 'Estado'),
              icon: 'activity',
              ...STATUS[snapshot.status],
            },
            ...(snapshot.salt_days === null
              ? []
              : [
                  {
                    label: L(
                      'Salt left (days)',
                      'Sel restant (jours)',
                      'Salz (Tage)',
                      'Sal (días)',
                    ),
                    icon: 'package',
                    value: snapshot.salt_days,
                    color: low ? WIDGET_COLORS.WARNING : WIDGET_COLORS.NEUTRAL,
                  },
                ]),
            ...(snapshot.hardness_in_fh === null || snapshot.hardness_out_fh === null
              ? []
              : [
                  {
                    label: L(
                      'Hardness in → out (°fH)',
                      'Dureté entrée → sortie (°f)',
                      'Härte ein → aus (°fH)',
                      'Dureza entrada → salida (°fH)',
                    ),
                    icon: 'filter',
                    value: `${snapshot.hardness_in_fh} → ${snapshot.hardness_out_fh}`,
                    color: WIDGET_COLORS.NEUTRAL,
                  },
                ]),
          ],
        });
      }
      components.push({
        type: 'button',
        label: L('Refresh', 'Actualiser', 'Aktualisieren', 'Actualizar'),
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH },
      });
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${SOFTENER_WIDGET}.${actionKey}`);
      if (actionKey !== ACTIONS.REFRESH) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      try {
        await readSoftener(gladys, config, { emitEvents: false });
      } catch (err) {
        // Throwing acks the action as failed: the message reaches the user.
        throw new Error(messageForError(err).en, { cause: err });
      }
      return MESSAGES.refreshed;
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
