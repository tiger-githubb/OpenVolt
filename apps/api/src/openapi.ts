import {
  errorSchema,
  healthSchema,
  REPORT_REFUSALS,
  reportReceiptSchema,
  reportSubmissionSchema,
  zoneListSchema,
  zoneStatusListSchema,
  zoneStatusSchema,
} from "@openvolt/core/api";
import * as z from "zod/mini";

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
  description: "L'état des zones ouvertes, calculé à l'heure indiquée.",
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

/** Un même statut HTTP peut couvrir plusieurs refus. */
function describeRefusals() {
  const byStatus = Map.groupBy(
    REPORT_REFUSALS,
    (code) => REFUSALS[code].httpStatus,
  );
  return Object.fromEntries(
    [...byStatus].map(([httpStatus, group]) => [
      httpStatus,
      describeAnswer(
        group
          .map((code) => `\`${code}\` : ${REFUSALS[code].message}`)
          .join(". "),
        "Error",
      ),
    ]),
  );
}

function describeReportSubmission() {
  const { content } = describeAnswer("", "ReportSubmission");
  return {
    post: {
      operationId: "sendReport",
      summary: "Envoyer un signalement",
      requestBody: { required: true, content },
      responses: {
        "201": describeAnswer(
          "Signalement pris en compte. Un envoi répété reçoit la même réponse",
          "ReportReceipt",
        ),
        ...describeRefusals(),
        "500": describeAnswer("Erreur interne", "Error"),
      },
    },
  };
}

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
      "/v1/reports": describeReportSubmission(),
    },
    components: { schemas: describeSchemas() },
  };
}
