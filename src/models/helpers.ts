import mongoose, { Model, Schema } from "mongoose";

export const CLEAN_SCHEMA_OPTIONS = {
  versionKey: false,
  toJSON: {
    transform(_doc: unknown, ret: Record<string, unknown>) {
      delete ret._id;
      return ret;
    },
  },
  toObject: {
    transform(_doc: unknown, ret: Record<string, unknown>) {
      delete ret._id;
      return ret;
    },
  },
} as const;

export function getOrCreateModel<T>(name: string, schema: Schema<T>): Model<T> {
  return (mongoose.models[name] as Model<T> | undefined) ?? mongoose.model<T>(name, schema);
}

export function stripMongoIds<T extends Record<string, unknown>>(docs: T[]): Omit<T, "_id" | "__v">[] {
  return docs.map((doc) => {
    const { _id: _omitId, __v: _omitV, ...rest } = doc;
    void _omitId;
    void _omitV;
    return rest;
  });
}
