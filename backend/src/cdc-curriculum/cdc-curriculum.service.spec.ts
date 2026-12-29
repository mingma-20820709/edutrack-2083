import { BadRequestException } from '@nestjs/common';
import { Connection, Types } from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CdcCurriculumService } from './cdc-curriculum.service.js';

describe('CdcCurriculumService draft management', () => {
  const collection = {
    findOne: vi.fn(),
    countDocuments: vi.fn(),
    insertOne: vi.fn(),
    findOneAndUpdate: vi.fn(),
  };
  const db = { collection: jest.fn(() => collection) };
  let service: CdcCurriculumService;

  beforeEach(() => {
    vi.clearAllMocks();
    db.collection.mockReturnValue(collection);
    service = new CdcCurriculumService({ db } as unknown as Connection);
  });

  it('rejects draft writes to collections outside the editable allowlist', async () => {
    await expect(service.createDraft('cdc_subjects', {})).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.updateDraft('cdc_subjects', new Types.ObjectId().toString(), { title: 'Changed' }))
      .rejects.toBeInstanceOf(BadRequestException);
  });

  it('requires dataset identity, code and registered source codes', async () => {
    await expect(service.createDraft('cdc_content_nodes', { title: 'Missing required fields' }))
      .rejects.toThrow('datasetCode, datasetVersion and code are required.');
  });

  it('creates a draft only after checking source and duplicate references', async () => {
    collection.findOne.mockResolvedValueOnce(null);
    collection.countDocuments.mockResolvedValueOnce(1);
    collection.insertOne.mockResolvedValueOnce({ insertedId: new Types.ObjectId() });

    const result = await service.createDraft('cdc_content_nodes', {
      datasetCode: 'CDC-TEST',
      datasetVersion: '2082',
      code: 'NODE-001',
      title: 'Test node',
      sourceCodes: ['SRC-001'],
      verificationStatus: 'verified',
      unexpectedField: 'discard me',
    });

    expect(collection.findOne).toHaveBeenCalledWith({
      datasetCode: 'CDC-TEST', datasetVersion: '2082', code: 'NODE-001',
    });
    expect(collection.countDocuments).toHaveBeenCalledWith({
      datasetCode: 'CDC-TEST', datasetVersion: '2082', code: { $in: ['SRC-001'] },
    });
    expect(collection.insertOne).toHaveBeenCalledWith(expect.objectContaining({
      code: 'NODE-001',
      verificationStatus: 'draft',
      title: 'Test node',
    }));
    expect(result).not.toHaveProperty('unexpectedField');
  });

  it('rejects updates with no editable fields', async () => {
    const id = new Types.ObjectId();
    collection.findOne.mockResolvedValueOnce({
      _id: id,
      datasetCode: 'CDC-TEST',
      datasetVersion: '2082',
      code: 'NODE-001',
      sourceCodes: ['SRC-001'],
      verificationStatus: 'draft',
    });

    await expect(service.updateDraft('cdc_content_nodes', id.toString(), { verificationStatus: 'verified' }))
      .rejects.toThrow('Provide at least one editable curriculum field.');
  });

  it('does not edit verified records in place', async () => {
    const id = new Types.ObjectId();
    collection.findOne.mockResolvedValueOnce({
      _id: id,
      verificationStatus: 'verified',
    });

    await expect(service.updateDraft('cdc_content_nodes', id.toString(), { title: 'Replacement' }))
      .rejects.toThrow('Only draft or needs-review records can be edited.');
  });

  it('rejects an update when the record changes before the write completes', async () => {
    const id = new Types.ObjectId();
    collection.findOne.mockResolvedValueOnce({
      _id: id,
      datasetCode: 'CDC-TEST',
      datasetVersion: '2082',
      code: 'NODE-001',
      sourceCodes: ['SRC-001'],
      verificationStatus: 'draft',
    });
    collection.findOne.mockResolvedValueOnce(null);
    collection.countDocuments.mockResolvedValueOnce(1);
    collection.findOneAndUpdate.mockResolvedValueOnce(null);

    await expect(service.updateDraft('cdc_content_nodes', id.toString(), { title: 'Changed' }))
      .rejects.toThrow('Curriculum record changed during the update; reload it and try again.');
  });
});
