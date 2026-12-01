# BWT Perla

Monitor your BWT Perla water softener from Gladys, locally: salt level, water usage, hardness and alerts. Nothing leaves your home network.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **BWT Perla** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

1. On the softener, enable the local API in its menu (firmware 2.02xx or later) and register the device in the BWT app: this gives you its **login code**.
2. In the **Configuration** tab, enter the **IP address** of the softener (give it a fixed address in your router) and the **login code**.
3. Click **Test the connection**, then save. The refresh interval defaults to 5 minutes (1 minute minimum).

## Usage

Open the **Discovery** tab and add the **BWT Perla** device. It exposes the status (0 ok, 1 warning, 2 error), the salt level and remaining days, the flow rate, the water treated today, this month and this year, the water blended since setup, the inlet and outlet hardness (°fH) and the number of regenerations.

### Scenes and dashboards

Triggers:

- **Regeneration done**: the regeneration counter increased (variables: count, salt level).
- **Salt running low**: the salt level dropped below 15 % (variables: salt level, days left).
- **Status changed**: the softener switched between ok, warning and error; filter on the new status (variables: status, error codes).

Action: **Refresh the softener** reads the softener now and returns the salt level, the water treated today and the status.

Widget **BWT Perla softener**: salt gauge, water treated today, status, days of salt left, hardness in/out and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-bwt-perla/issues).
