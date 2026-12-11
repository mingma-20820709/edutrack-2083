import { ForbiddenException } from '@nestjs/common';
import { Aggregate, HydratedDocument, Query, Schema } from 'mongoose';
import { getCurrentSchoolId } from './school-context.js';

const tenantExemptSchemas = new WeakSet<Schema>();

export function skipSchoolTenant(schema: Schema): void {
  tenantExemptSchemas.add(schema);
}

const scopedOperations = [
  'countDocuments',
  'deleteMany',
  'deleteOne',
  'find',
  'findOne',
  'findOneAndDelete',
  'findOneAndReplace',
  'findOneAndUpdate',
  'replaceOne',
  'updateMany',
  'updateOne',
] as const;

export const schoolTenantPlugin = (schema: Schema): void => {
  if (tenantExemptSchemas.has(schema)) return;

  schema.add({
    schoolId: {
      type: Schema.Types.ObjectId,
      ref: 'School',
      required: true,
    },
  });

  const indexes = schema.indexes();
  schema.clearIndexes();
  for (const [keys, options] of indexes) {
    if (options.unique !== true) {
      schema.index(keys, options);
      continue;
    }

    const scopedKeys = { schoolId: 1 as const, ...keys };
    const scopedOptions = { ...options };
    delete scopedOptions.sparse;
    scopedOptions.partialFilterExpression = {
      $and: [
        { schoolId: { $exists: true } },
        ...(options.partialFilterExpression
          ? [options.partialFilterExpression]
          : Object.keys(keys)
            .filter((key) => schema.path(key)?.options.required !== true)
            .map((key) => ({ [key]: { $exists: true } }))),
      ],
    };
    schema.index(scopedKeys, scopedOptions);
  }

  schema.index({ schoolId: 1 });

  schema.pre(
    new RegExp(`^(?:${scopedOperations.join('|')})$`),
    function (this: Query<any, any>) {
    const schoolId = getCurrentSchoolId();
    if (!schoolId) {
      throw new ForbiddenException('School context is required');
    }
    this.setQuery({
      $and: [
        this.getFilter(),
        { schoolId },
      ],
    });
    },
  );

  schema.pre('estimatedDocumentCount', function (this: Query<any, any>) {
    throw new ForbiddenException(
      'Unscoped document counts are not allowed',
    );
  });

  schema.pre('aggregate', function (this: Aggregate<any>) {
    const schoolId = getCurrentSchoolId();
    if (!schoolId) {
      throw new ForbiddenException('School context is required');
    }
    const firstStage = this.pipeline()[0];
    if (firstStage && '$geoNear' in firstStage) {
      firstStage.$geoNear.query = {
        $and: [
          firstStage.$geoNear.query ?? {},
          { schoolId },
        ],
      };
      return;
    }
    this.pipeline().unshift({ $match: { schoolId } });
  });

  // Mongoose runs document validation before `pre('save')` hooks. Populate
  // the tenant key before validation so required schoolId fields pass on create.
  schema.pre('validate', function (this: HydratedDocument<Record<string, unknown>>) {
    if (!this.isNew) return;
    const schoolId = getCurrentSchoolId();
    if (!schoolId) {
      throw new ForbiddenException('School context is required');
    }
    this.set('schoolId', schoolId);
  });

  schema.pre('save', function (this: HydratedDocument<Record<string, unknown>>) {
    const schoolId = getCurrentSchoolId();
    if (!schoolId) {
      throw new ForbiddenException('School context is required');
    }
    if (this.isNew) return;
    if (String(this.get('schoolId')) !== schoolId) {
      throw new ForbiddenException('Cannot move a record between schools');
    }
  });
};
