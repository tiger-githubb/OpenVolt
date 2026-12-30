import { createFileRoute } from "@tanstack/react-router";

import { NotFoundPage } from "../not-found-page";

// Produit le fichier 404.html, servi par Cloudflare pour une adresse inconnue.
export const Route = createFileRoute("/404")({ component: NotFoundPage });
