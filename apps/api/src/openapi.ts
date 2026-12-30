import {
  ADMIN_REFUSALS,
  detailedReportPageSchema,
  suspensionChangeSchema,
  visibilityChangeSchema,
} from "@openvolt/core/admin";
import {
  errorSchema,
  healthSchema,
  openingReceiptSchema,
  openingRequestSchema,
  reportReceiptSchema,
  reportSubmissionSchema,
  zoneListSchema,
  zoneStatusListSchema,
  zoneStatusSchema,
} from "@openvolt/core/api";
import * as z from "zod/mini";

import { ACTION_REFUSALS } from "./admin/admin-routes";
import { ACCESS_REFUSALS } from "./admin/session";
import { OPENING_REFUSAL_ANSWERS } from "./opening-requests";
import { REFUSALS } from "./reports";

const SCHEMA_PATH = "#/components/schemas/";

const sharedSchemas = z.registry<{ id: string; description: string }>();
sharedSchemas.add(healthSchema, {
  id: "Health",
  description: "Le service répond, et sa version.",
});
sharedSchemas.add(zoneListSchema, {
  id: "ZoneList",
  description: "Toutes les zones, avec leur statut d'ouverture.",
});
sharedSchemas.add(zoneStatusSchema, {
  id: "ZoneStatus",
  description:
    "L'état d'une zone. `count` est un nombre de téléphones et `shade` une nuance qui en dépend, pas une gravité. « outage » : pas de courant. « power » : courant disponible.",
});
sharedSchemas.add(zoneStatusListSchema, {
  id: "ZoneStatusList",
  description:
    "L'état des zones ouvertes, calculé à `calculatedAt` et gardé 60 secondes. `sentAt` est l'heure du serveur à l'envoi de la réponse.",
});
sharedSchemas.add(reportSubmissionSchema, {
  id: "ReportSubmission",
  description:
    "Ce qu'une personne constate chez elle. `ageSeconds` est l'ancienneté de l'observation, de 0 à 24 heures. Répéter un envoi avec le même `submissionId` ne compte qu'une fois. `replacesSubmissionId` désigne l'envoi corrigé, du même téléphone et de la même zone. S'il a déjà été corrigé, sa dernière correction est remplacée.",
});
sharedSchemas.add(reportReceiptSchema, {
  id: "ReportReceipt",
  description: "Le nouvel état de la zone, signalement compris.",
});
sharedSchemas.add(openingRequestSchema, {
  id: "OpeningRequest",
  description:
    "Le souhait de voir une préfecture ouverte aux signalements. `prefectureId` est l'identifiant d'une zone de type « prefecture ». Un téléphone compte une fois par préfecture.",
});
sharedSchemas.add(openingReceiptSchema, {
  id: "OpeningReceipt",
  description: "La préfecture demandée. Aucune date n'est promise.",
});
sharedSchemas.add(detailedReportPageSchema, {
  id: "DetailedReportPage",
  description:
    "Des signalements, du dernier reçu au plus ancien. `consideration` vaut « late » s'il est arrivé trop tard pour changer la carte, et « replaced » s'il a été corrigé. `shortPhoneCode` est le début du code du téléphone, ou `null` après son effacement. `isHidden` : masqué par un mainteneur, il ne compte plus.",
});
sharedSchemas.add(visibilityChangeSchema, {
  id: "VisibilityChange",
  description: "L'état voulu : masqué ou non.",
});
sharedSchemas.add(suspensionChangeSchema, {
  id: "SuspensionChange",
  description: "L'état voulu : signalements suspendus ou non.",
});
sharedSchemas.add(errorSchema, { id: "Error", description: "Un refus." });

function describeSchemas() {
  const { schemas } = z.toJSONSchema(sharedSchemas, {
    uri: (id) => `${SCHEMA_PATH}${id}`,
    override: ({ jsonSchema }) => {
      // Le format suffit : la règle complète est illisible.
      if (jsonSchema.format === "date-time") {
        delete jsonSchema.pattern;
      }
    },
  });
  // Dans un document OpenAPI, la place d'un schéma suffit à l'identifier.
  return Object.fromEntries(
    Object.entries(schemas).map(([name, schema]) => [
      name,
      { ...schema, $schema: undefined, $id: undefined },
    ]),
  );
}

function describeAnswer(description: string, schemaName: string) {
  return {
    description,
    content: {
      "application/json": { schema: { $ref: `${SCHEMA_PATH}${schemaName}` } },
    },
  };
}

function describeRead(id: string, summary: string, schemaName: string) {
  return {
    get: {
      operationId: id,
      summary,
      responses: {
        "200": describeAnswer(summary, schemaName),
        "500": describeAnswer("Erreur interne", "Error"),
      },
    },
  };
}

type Refusals = Record<string, { httpStatus: number; message: string }>;

/** Un même statut HTTP peut couvrir plusieurs refus. */
function describeRefusals(refusals: Refusals) {
  const byStatus = Map.groupBy(
    Object.entries(refusals),
    ([, { httpStatus }]) => httpStatus,
  );
  return Object.fromEntries(
    [...byStatus].map(([httpStatus, group]) => [
      httpStatus,
      describeAnswer(
        group
          .map(([code, { message }]) => `\`${code}\` : ${message}`)
          .join(". "),
        "Error",
      ),
    ]),
  );
}

type SendDescription = {
  id: string;
  summary: string;
  bodySchema: string;
  accepted: ReturnType<typeof describeAnswer>;
  refusals: Refusals;
};

function describeSend(send: SendDescription) {
  const { content } = describeAnswer("", send.bodySchema);
  return {
    post: {
      operationId: send.id,
      summary: send.summary,
      requestBody: { required: true, content },
      responses: {
        "201": send.accepted,
        ...describeRefusals(send.refusals),
        "500": describeAnswer("Erreur interne", "Error"),
      },
    },
  };
}

function describeAccessRefusals() {
  return Object.fromEntries(
    ADMIN_REFUSALS.map((code) => {
      const { httpStatus, message } = ACCESS_REFUSALS[code];
      return [
        String(httpStatus),
        describeAnswer(`\`${code}\` : ${message}`, "Error"),
      ];
    }),
  );
}

/** Une lecture réservée aux mainteneurs. */
function describeAdminRead(id: string, summary: string, schemaName: string) {
  const { get } = describeRead(id, summary, schemaName);
  return {
    ...get,
    security: [{ maintainerSession: [] }],
    responses: { ...get.responses, ...describeAccessRefusals() },
  };
}

function describeActionRefusal(code: keyof typeof ACTION_REFUSALS) {
  const { httpStatus, message } = ACTION_REFUSALS[code];
  return {
    [httpStatus]: describeAnswer(`\`${code}\` : ${message}`, "Error"),
  };
}

/** Une action réservée aux mainteneurs, à demander depuis le même site. */
function describeAdminAction(id: string, summary: string, schemaName: string) {
  const { content } = describeAnswer("", schemaName);
  return {
    operationId: id,
    summary,
    description:
      "Répéter la demande n'a pas d'effet de plus. Une requête venue d'un autre site est refusée (403).",
    security: [{ maintainerSession: [] }],
    requestBody: { required: true, content },
    responses: {
      "200": describeAnswer(
        "C'est fait. L'état des zones ouvertes, sans le cache public",
        "ZoneStatusList",
      ),
      ...describeActionRefusal("invalid_request"),
      ...describeAccessRefusals(),
      "500": describeAnswer("Erreur interne", "Error"),
    },
  };
}

function describeVisibilityChange() {
  const action = describeAdminAction(
    "changeReportVisibility",
    "Masquer ou rétablir un signalement",
    "VisibilityChange",
  );
  return {
    put: {
      ...action,
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          schema: { type: "integer", minimum: 0 },
        },
      ],
      responses: {
        ...action.responses,
        ...describeActionRefusal("unknown_report"),
      },
    },
  };
}

function describeReportPages() {
  const summary = "Derniers signalements reçus, page par page";
  const read = describeAdminRead(
    "listDetailedReports",
    summary,
    "DetailedReportPage",
  );
  return {
    get: {
      ...read,
      parameters: [
        {
          name: "before",
          in: "query",
          description: "Le `nextBefore` de la page précédente.",
          schema: { type: "integer", minimum: 0 },
        },
      ],
      responses: {
        ...read.responses,
        ...describeActionRefusal("invalid_request"),
      },
    },
  };
}

function describeRedirect(id: string, summary: string, description: string) {
  return {
    get: { operationId: id, summary, responses: { "302": { description } } },
  };
}

const authPaths = {
  "/v1/auth/github": describeRedirect(
    "startSignIn",
    "Commencer la connexion d'un mainteneur",
    "Vers GitHub, ou vers le tableau de bord si la connexion n'est pas configurée",
  ),
  "/v1/auth/github/callback": describeRedirect(
    "finishSignIn",
    "Terminer la connexion, au retour de GitHub",
    "Vers le tableau de bord, avec la raison après le `#` en cas d'échec",
  ),
  "/v1/auth/logout": {
    post: {
      operationId: "signOut",
      summary: "Fermer la session",
      responses: {
        "204": { description: "Session fermée" },
        "403": describeAnswer("Requête venue d'un autre site", "Error"),
      },
    },
  },
};

export function describeApi() {
  return {
    openapi: "3.1.1",
    info: {
      title: "API d'Ezo",
      version: "1",
      description:
        "Ce que les habitants observent de l'électricité, zone par zone. Ce n'est pas un service officiel.",
      license: { name: "AGPL-3.0-only", identifier: "AGPL-3.0-only" },
    },
    paths: {
      "/health": describeRead("readHealth", "État du service", "Health"),
      "/v1/zones": describeRead(
        "listZones",
        "Zones et statut d'ouverture",
        "ZoneList",
      ),
      "/v1/zones/status": describeRead(
        "listZoneStatuses",
        "État de toutes les zones ouvertes",
        "ZoneStatusList",
      ),
      "/v1/reports": describeSend({
        id: "sendReport",
        summary: "Envoyer un signalement",
        bodySchema: "ReportSubmission",
        accepted: describeAnswer(
          "Signalement pris en compte. Un envoi répété reçoit la même réponse",
          "ReportReceipt",
        ),
        refusals: REFUSALS,
      }),
      "/v1/opening-requests": describeSend({
        id: "requestOpening",
        summary: "Demander l'ouverture d'une préfecture",
        bodySchema: "OpeningRequest",
        accepted: describeAnswer(
          "Demande enregistrée. Une demande répétée reçoit la même réponse",
          "OpeningReceipt",
        ),
        refusals: OPENING_REFUSAL_ANSWERS,
      }),
      ...authPaths,
      "/v1/admin/reports": describeReportPages(),
      "/v1/admin/reports/{id}/visibility": describeVisibilityChange(),
      "/v1/admin/suspension": {
        put: describeAdminAction(
          "changeSuspension",
          "Suspendre ou reprendre tous les signalements",
          "SuspensionChange",
        ),
      },
      "/v1/admin/zones/status": {
        get: describeAdminRead(
          "listFreshZoneStatuses",
          "État des zones ouvertes, sans le cache public",
          "ZoneStatusList",
        ),
      },
    },
    components: {
      schemas: describeSchemas(),
      securitySchemes: {
        maintainerSession: {
          type: "apiKey",
          in: "cookie",
          name: "__Host-ezo-session",
          description: "Ouverte par la connexion GitHub, pour 7 jours.",
        },
      },
    },
  };
}
