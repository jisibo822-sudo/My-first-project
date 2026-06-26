const normalizeRecordSlug = (value) => {
  const slug = String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48);

  return slug || "unknown";
};

export const createScopedId = (prefix, parts, records) => {
  const baseId = `${prefix}_${parts.map(normalizeRecordSlug).join("_")}`;
  let candidateId = baseId;
  let suffix = 2;

  while (records.some((record) => record.id === candidateId)) {
    candidateId = `${baseId}_${suffix}`;
    suffix += 1;
  }

  return candidateId;
};
