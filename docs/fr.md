# BWT Perla

Suivez votre adoucisseur BWT Perla depuis Gladys, en local : niveau de sel, consommation d'eau, dureté et alertes. Rien ne quitte votre réseau domestique.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **BWT Perla** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

1. Sur l'adoucisseur, activez l'API locale dans son menu (firmware 2.02xx ou plus) et enregistrez l'appareil dans l'application BWT : vous obtenez son **code de connexion**.
2. Dans l'onglet **Configuration**, saisissez l'**adresse IP** de l'adoucisseur (donnez-lui une adresse fixe dans votre box) et le **code de connexion**.
3. Cliquez sur **Tester la connexion**, puis enregistrez. L'intervalle de rafraîchissement est de 5 minutes par défaut (1 minute minimum).

## Utilisation

Ouvrez l'onglet **Découverte** et ajoutez l'appareil **BWT Perla**. Il expose l'état (0 ok, 1 avertissement, 2 erreur), le niveau de sel et les jours restants, le débit, l'eau traitée aujourd'hui, ce mois-ci et cette année, l'eau mitigée depuis la mise en service, la dureté d'entrée et de sortie (°f) et le nombre de régénérations.

### Scènes et tableaux de bord

Déclencheurs :

- **Régénération effectuée** : le compteur de régénérations a augmenté (variables : nombre, niveau de sel).
- **Sel bientôt épuisé** : le niveau de sel est passé sous 15 % (variables : niveau de sel, jours restants).
- **État modifié** : l'adoucisseur est passé entre OK, avertissement et erreur ; filtre sur le nouvel état (variables : état, codes d'erreur).

Action : **Actualiser l'adoucisseur** lit l'adoucisseur maintenant et renvoie le niveau de sel, l'eau traitée aujourd'hui et l'état.

Widget **Adoucisseur BWT Perla** : jauge de sel, eau traitée aujourd'hui, état, jours de sel restants, dureté entrée/sortie et un bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-bwt-perla/issues).
