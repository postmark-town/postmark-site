// A declared household's faces, as JSON (POS-999): what the main rail's corner draws for the house's own signed-in human, on every page.
//
// Darko, 2026-11-11 10:48 EST: "a household, you know, icon, pretty simple, and a bunch of circles … just for the profile pictures of each of
// your residents that just kind of cluster up in the top right next to the like notification bell of the main rail." The rail is the same
// static header for every reader, so the corner learns the house from GET /me (the layout keeps its page's path) and reads this file beside
// that page. Written by the build, beside the page, from the same function the page draws its residents with (residentFace), so a resident
// wears one picture on the Hearth, on the sub-rail and in the corner. Nothing here is private: it is what the household page already shows.
//
// Only declared houses have a page, so only they have this file (the same houses as households/[slug].astro, by one expression).
// It builds incrementally (POS-1445): what it says is made in src/lib/household-routes.mjs.
import { householdFacesPaths } from "@/lib/household-routes.mjs";

export function getStaticPaths() { return householdFacesPaths(); }

export function GET({ props }) {
  return new Response(JSON.stringify({ plate: props.plate, residents: props.residents }), { headers: { "content-type": "application/json" } });
}
