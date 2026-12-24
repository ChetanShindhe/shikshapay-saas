import mongoose from "mongoose";

export const CLEAN_SCHEMA_OPTIONS = {
  versionKey: false,
  toJSON: {
    transform(_doc, ret) {
      delete ret._id;
      return ret;
    },
  },
  toObject: {
    transform(_doc, ret) {
      delete ret._id;
      return ret;
    },
  },
};

export function getOrCreateModel(name, schema) {
  return mongoose.models[name] ?? mongoose.model(name, schema);
}

export function stripMongoIds(docs) {
  return docs.map((doc) => {
    const { _id, __v, ...rest } = doc;
    void _id;
    void __v;
    return rest;
  });
}
