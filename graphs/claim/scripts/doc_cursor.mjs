// Step "doc_cursor" of the SERV graph "laydays-claim": hand the next provided document to the document decision.
// A run stops after 50 visits, so no more than 12 documents are taken. A voyage with more is refused with a
// plain cause, never silently trimmed.

const MAX_DOCUMENTS = 12;

export default function docCursor(input) {
  const docs = input.documents || [];
  if (docs.length > MAX_DOCUMENTS) return { result: { done: true, index: -1, document: null, refused: "more than " + MAX_DOCUMENTS + " documents; a person must group them" }, case: "done" };
  const index = (input.matched || []).length;
  if (index >= docs.length) return { result: { done: true, index: -1, document: null, refused: null }, case: "done" };
  return { result: { done: false, index, document: { name: docs[index].name, first_page: String(docs[index].first_page || "").slice(0, 2000) }, refused: null }, case: "next" };
}
