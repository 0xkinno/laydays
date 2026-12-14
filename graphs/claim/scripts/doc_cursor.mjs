// Step "doc_cursor" of the SERV graph "laydays-claim": hand the next provided document to the document decision.
// A run stops after 50 visits, so no more than 12 documents are taken. A voyage with more is refused with a
// plain cause, never silently trimmed.
//
// The graph feeds this step `matched`: `kinds` is the list this step published last time (null on entry) and
// `latest` is the kind the decision chose for the document it was just given (null on entry). The step appends
// `latest` once, so the number of kinds is the number of documents already classified, and that is the next index.

const MAX_DOCUMENTS = 12;

export default function docCursor(input) {
  const raw = input.documents;
  const docs = Array.isArray(raw) ? raw : [];
  if (docs.length > MAX_DOCUMENTS) {
    return { result: { done: true, index: 0, document: null, matched: [], refused: "More than " + MAX_DOCUMENTS + " documents were provided." }, case: "done" };
  }
  const m = input.matched;
  const kinds = Array.isArray(m) ? [...m] : m && Array.isArray(m.kinds) ? [...m.kinds] : [];
  if (m && !Array.isArray(m) && m.latest) kinds.push(m.latest);
  const index = kinds.length;
  if (index < docs.length && docs[index]) {
    const d = docs[index];
    return { result: { done: false, index, document: { name: String(d.name || ""), first_page: String(d.first_page || ""), sha256: String(d.sha256 || "") }, matched: kinds, refused: null }, case: "next" };
  }
  return { result: { done: true, index, document: null, matched: kinds, refused: null }, case: "done" };
}
