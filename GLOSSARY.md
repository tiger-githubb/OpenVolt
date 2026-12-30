# OpenVolt

Vocabulaire commun pour décrire ce que les habitants observent de l'électricité autour d'eux et ce que la carte en déduit.

## Language

**OpenVolt** :
Projet open source et communauté qui construit **Ezo**.
_Avoid_ : nom de l'application

**Ezo** :
Application publique où les **participants** consultent la carte et envoient des **signalements**.
_Avoid_ : OpenVolt pour désigner l'application

**Coupure** :
Absence de courant du réseau public qui touche plusieurs logements voisins. Un logement alimenté par un groupe électrogène, une batterie ou du solaire reste concerné.
_Avoid_ : panne, délestage, incident

**Problème isolé** :
Absence de courant limitée à un seul logement. Ce n'est pas une **coupure**.
_Avoid_ : coupure individuelle

**Signalement** :
Déclaration volontaire d'un habitant sur la présence ou l'absence de courant du réseau public. Un signalement seul ne prouve pas une **coupure**.
_Avoid_ : alerte, incident

**Coupure à confirmer** :
État d'une **zone** où une **coupure** est signalée, sans assez de **signalements** concordants pour la juger probable.
_Avoid_ : alerte, fausse coupure

**Coupure probable** :
État d'une **zone** où plusieurs **signalements** concordants indiquent une **coupure**. Elle est dite partielle si d'autres signalements indiquent que l'électricité est disponible.
_Avoid_ : coupure confirmée, coupure officielle

**Électricité disponible** :
État d'une **zone** où plusieurs **signalements** concordants indiquent la présence de courant du réseau public.
_Avoid_ : normal, tout va bien

**Électricité à confirmer** :
État d'une **zone** où la présence de courant est signalée, sans assez de **signalements** pour la juger disponible.
_Avoid_ : retour du courant, probablement disponible

**Aucune information** :
État d'une **zone** sans **signalement** depuis plus de 2 heures. Il ne signifie jamais que l'électricité est disponible.
L'écran affiche « On ne sait pas ».
_Avoid_ : pas de coupure, état inconnu

**Courant noté par l'équipe** :
Information d'un **mainteneur** sur la présence de courant dans une **zone**, valable 7 jours. Ce n'est pas un **signalement** : l'écran indique « Selon l'équipe Ezo ».
_Avoid_ : signalement de l'équipe, donnée de départ

**Coupure programmée** :
**Coupure** annoncée à l'avance par la société d'électricité. L'annonce ne prouve pas qu'elle a eu lieu.
_Avoid_ : coupure prévue, prédiction

**Coupure prévue** :
**Coupure** future estimée par OpenVolt à partir de l'historique. Elle n'est ni annoncée ni garantie.
_Avoid_ : coupure programmée, coupure annoncée

**Zone** :
Partie du territoire cliquable sur la carte, à laquelle se rattachent les **signalements**. Son nom doit être celui que les habitants utilisent.
_Avoid_ : cellule, polygone, secteur

**Zone étendue** :
**Zone** d'au moins 10 km². Une **coupure** peut n'en toucher qu'une partie.
_Avoid_ : grande zone, canton

**Ma zone** :
**Zone** qu'une personne définit comme la sienne à sa première visite. Ce choix reste sur son téléphone.
_Avoid_ : favori, zone suivie, domicile

**Zone verrouillée** :
**Zone** visible sur la carte qui n'accepte pas encore de **signalements**. On peut seulement demander son ouverture.
_Avoid_ : zone inactive, zone sans information

**Demande d'ouverture** :
Souhait exprimé par une personne de voir une préfecture ouverte aux **signalements**. Les **mainteneurs** décident.
_Avoid_ : inscription, vote

**Participant** :
Personne qui envoie des **signalements**. Participer ne demande aucun compte.
_Avoid_ : utilisateur, membre, inscrit

**Contributeur** :
Personne qui aide à construire le projet, par exemple en développant. À ne pas confondre avec un **participant**.
_Avoid_ : participant, inscrit

**Mainteneur** :
Personne qui décide des évolutions du projet et valide les contributions.
_Avoid_ : admin, propriétaire
