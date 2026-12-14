// Step "doc_cursor" of the SERV graph "laydays-claim": hand the next provided document to the document decision.
// A run stops after 50 visits, so no more than 12 documents are taken. A voyage with more is refused with a
// plain cause, never silently trimmed.

const MAX_DOCUMENTS = 12;

export default function docCursor(input) {
  // The graph may hand over the list as an array or as an object of entries; take either, and never read past the end.
  const raw = input.documents;
  const docs = Array.isArray(raw) ? raw : raw && typeof raw === "object" ? Object.values(raw) : [];
  if (docs.length > MAX_DOCUMENTS) return { result: { done: true, index: -1, document: null, matched: [], refused: "more than " + MAX_DOCUMENTS + " documents; a person must group them" }, case: "done" };
  const m = input.matched;
  const matched = Array.isArray(m) ? m : [];
  const index = Array.isArray(m) ? m.length : typeof m === "number" ? m : m && typeof m === "object" ? Object.keys(m).length : 0;
  if (index >= docs.length || !docs[index]) return { result: { done: true, index: -1, document: null, matched, refused: null }, case: "done" };
  return { result: { done: false, index, document: { name: String(docs[index].name || ""), first_page: String(docs[index].first_page || "").slice(0, 2000), sha256: String(docs[index].sha256 || "") }, matched, refused: null }, case: "next" };
}
