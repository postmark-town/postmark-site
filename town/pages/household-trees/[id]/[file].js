// /household-trees/<id>/stage-<n>.<ext> — a donors' tree design's stage picture, served from the site's own origin (CORE-342).
//
// Written by the build beside every other page, from the designs the sync copied (src/data/postmark/household-trees.json, from the town repo's
// PROJECTS/household-trees/<id>/ by tools/sync-hearths.mjs, which refuses an incomplete design and a picture that is not what its name says). Only a
// complete design has pictures here (tree.mjs § treeDesigns, the same test the Hearth draws by), so the page never points at a picture this build did
// not make. Same origin, so the Hearth's policy (img-src 'self') needs nothing new.
import rows from "@/data/postmark/household-trees.json";
import { treeDesigns } from "@/lib/hearth/tree.mjs";

export function getStaticPaths() {
  const raw = new Map((Array.isArray(rows) ? rows : []).map((r) => [String(r?.id ?? ""), r]));
  return treeDesigns(rows).flatMap((d) => raw.get(d.id).stages.map((s, i) => ({
    params: { id: d.id, file: `stage-${i + 1}.${s.ext}` },
    props: { type: String(s.type), data: String(s.data) },
  })));
}

export function GET({ props }) {
  return new Response(Buffer.from(props.data, "base64"), { headers: { "content-type": props.type } });
}
