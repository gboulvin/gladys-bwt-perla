// Texts shown by the code (action results, widget content, connection
// status), in the four languages of the integration.

import { BwtError } from './bwt.js';

export const MESSAGES = {
  connected: {
    en: 'Connected to the softener.',
    fr: "Connecté à l'adoucisseur.",
    de: 'Mit dem Enthärter verbunden.',
    es: 'Conectado al descalcificador.',
  },
  config: {
    en: 'Enter the address and the login code of the softener in the configuration.',
    fr: "Renseignez l'adresse et le code de connexion de l'adoucisseur dans la configuration.",
    de: 'Geben Sie in der Konfiguration die Adresse und den Login-Code des Enthärters ein.',
    es: 'Introduzca la dirección y el código de acceso del descalcificador en la configuración.',
  },
  unreachable: {
    en: 'Softener unreachable: check its address, power and Wi-Fi.',
    fr: 'Adoucisseur injoignable : vérifiez son adresse, son alimentation et le Wi-Fi.',
    de: 'Enthärter nicht erreichbar: Adresse, Strom und WLAN prüfen.',
    es: 'Descalcificador inaccesible: compruebe la dirección, la alimentación y el Wi-Fi.',
  },
  wrong_code: {
    en: 'The softener refused the login code, or its API is disabled.',
    fr: "L'adoucisseur a refusé le code de connexion, ou son API est désactivée.",
    de: 'Der Enthärter hat den Login-Code abgelehnt, oder die API ist deaktiviert.',
    es: 'El descalcificador rechazó el código, o su API está desactivada.',
  },
  api: {
    en: 'The softener answered something unexpected.',
    fr: "L'adoucisseur a répondu quelque chose d'inattendu.",
    de: 'Der Enthärter hat unerwartet geantwortet.',
    es: 'El descalcificador respondió algo inesperado.',
  },
  refreshed: {
    en: 'Values refreshed.',
    fr: 'Valeurs actualisées.',
    de: 'Werte aktualisiert.',
    es: 'Valores actualizados.',
  },
};

/** Multi-language message matching a failure of the client. */
export function messageForError(err) {
  return MESSAGES[err instanceof BwtError ? err.kind : 'api'] ?? MESSAGES.api;
}
