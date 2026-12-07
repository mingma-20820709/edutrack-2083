import { ConflictException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { ClassesService } from './classes.service.js';
import { SchoolClass } from './schemas/class.schema.js';
import { QueryClassesDto } from './dto/query-classes.dto.js';

describe('ClassesService', () => {
  let service: ClassesService;
  const classModel = {
    create: vi.fn(),
    find: vi.fn(),
    countDocuments: vi.fn(),
  };
  const userModel = {
    findOne: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClassesService,
        {
          provide: getModelToken(SchoolClass.name),
          useValue: classModel,
        },
        {
          provide: getModelToken('User'),
          useValue: userModel,
        },
      ],
    }).compile();

    service = module.get<ClassesService>(ClassesService);
  });

  it('normalizes section names when creating a class', async () => {
    const created = { _id: 'class-id', className: 'Grade 5', section: 'A' };
    classModel.create.mockResolvedValue(created);

    const result = await service.create({
      className: ' Grade 5 ',
      section: ' a ',
      academicYear: ' 2083 ',
    });

    expect(result).toBe(created);
    expect(classModel.create).toHaveBeenCalledWith({
      className: 'Grade 5',
      section: 'A',
      academicYear: '2083',
      roomNumber: undefined,
      description: undefined,
    });
  });

  it('reports duplicate class sections as a conflict', async () => {
    classModel.create.mockRejectedValue(
      Object.assign(new Error('duplicate key'), { code: 11000 }),
    );

    await expect(service.create({
      className: 'Grade 5',
      section: 'A',
      academicYear: '2083',
    })).rejects.toBeInstanceOf(ConflictException);
  });

  it('requires an active teacher account for class teacher assignment', async () => {
    userModel.findOne.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(null),
    });

    await expect(service.create({
      className: 'Grade 5',
      section: 'A',
      academicYear: '2083',
      classTeacherId: '507f1f77bcf86cd799439011',
    })).rejects.toBeInstanceOf(NotFoundException);

    expect(userModel.findOne).toHaveBeenCalledWith({
      _id: '507f1f77bcf86cd799439011',
      role: 'teacher',
      isActive: true,
    });
    expect(classModel.create).not.toHaveBeenCalled();
  });

  it('applies filters and pagination when listing classes', async () => {
    const resultRows = [{ _id: 'class-id' }];
    const queryBuilder = {
      populate: vi.fn().mockReturnThis(),
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(resultRows),
    };
    classModel.find.mockReturnValue(queryBuilder);
    classModel.countDocuments.mockResolvedValue(1);

    const query = Object.assign(new QueryClassesDto(), {
      page: 2,
      limit: 5,
      search: 'Grade 5',
      academicYear: '2083',
      isActive: true,
    });

    const response = await service.findAll(query);

    expect(classModel.find).toHaveBeenCalledWith({
      academicYear: '2083',
      isActive: true,
      $or: [
        { className: { $regex: 'Grade 5', $options: 'i' } },
        { section: { $regex: 'Grade 5', $options: 'i' } },
        { academicYear: { $regex: 'Grade 5', $options: 'i' } },
        { roomNumber: { $regex: 'Grade 5', $options: 'i' } },
      ],
    });
    expect(queryBuilder.skip).toHaveBeenCalledWith(5);
    expect(queryBuilder.limit).toHaveBeenCalledWith(5);
    expect(response).toMatchObject({
      data: resultRows,
      pagination: {
        total: 1,
        page: 2,
        limit: 5,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: true,
      },
    });
  });
});
