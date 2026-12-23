export function serializeDoc(doc) {
  if (!doc) return doc;
  if (typeof doc.toJSON === "function") {
    return doc.toJSON();
  }
  if (typeof doc === "object") {
    const out = { ...doc };
    if (out._id !== undefined && out.id === undefined) {
      out.id = String(out._id);
    }
    delete out.__v;
    delete out.passwordHash;
    return out;
  }
  return doc;
}

export function applySchemaTransforms(schema) {
  const transform = (_doc, ret) => {
    if (ret._id !== undefined) {
      ret._id = String(ret._id);
      ret.id = ret._id;
    }
    delete ret.__v;
    delete ret.passwordHash;
    return ret;
  };

  schema.set("toJSON", { virtuals: true, versionKey: false, transform });
  schema.set("toObject", { virtuals: true, versionKey: false, transform });
}

export function cleanOptionalObjectId(val) {
  if (val === "" || val === null || val === undefined) return null;
  return val;
}
