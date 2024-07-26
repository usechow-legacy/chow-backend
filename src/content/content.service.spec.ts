import { ConfigModule, ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { DatabaseService } from '../database/database.service';
import { ContentService } from './content.service';
import { MediaService } from 'src/media/media.service';
import { MetricsService } from 'src/metrics/metrics.service';
import { getLoggerToken } from 'nestjs-pino';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { getConnection } from 'test/connection';
import { contentSeedData } from 'seeds/content.seed';
import { BadRequestException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { ModelsService } from 'src/models/models.service';
import { ModelsModule } from 'src/models/models.module';

describe.skip('ContentService', () => {
  let service: ContentService;

  beforeAll(async () => {
    await getConnection().seed.run({
      directory: 'seeds',
      specific: 'content.seed.ts',
    });
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forFeature(async () => ({
          host: 'http://localhost:8080',
          spaces: {
            bucket: 'chow',
            region: 'fra1',
            key: {
              access: 'MH3E6OW36DJSPVI4QU42',
              secret: 'MZuR2Oqf39Z6ZsmPBRQQALxhGXcwbQ+E2QAsSGg5V3A',
            },
          },
        })),
        ModelsModule,
      ],
      providers: [
        ContentService,
        ModelsService,
        DatabaseService,
        MediaService,
        ConfigService,
        MetricsService,
        {
          provide: getLoggerToken('ProjectsService'),
          useValue: {},
        },
        { provide: CACHE_MANAGER, useValue: {} },
      ],
    })
      .overrideProvider(DatabaseService)
      .useValue({
        get connection() {
          return getConnection();
        },
      })
      .compile();

    service = module.get<ContentService>(ContentService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe.only('findAllByRelationId', () => {
    it('should throw model-field id not found', async () => {
      await expect(
        service.findAllByRelationId(
          contentSeedData.project,
          1,
          {
            limit: 10,
            page: 0,
          },
          [],
          [],
        ),
      ).rejects.toThrow(new NotFoundException(['model-field not found']));
    });

    it('should return first 10 relation elements', async () => {
      const result = await service.findAllByRelationId(
        contentSeedData.project,
        7,
        {
          limit: 10,
          page: 0,
        },
        [],
        [],
      );

      expect(result.data).toHaveLength(10);
      expect(result).toStrictEqual({
        data: contentSeedData.data.test_model_1.slice(0, 10).map((item) => ({
          ...item,
          created_at: expect.any(Date),
          updated_at: expect.any(Date),
        })),
        pagination: {
          has_more: true,
          limit: 10,
          next: 'http://localhost:8080/v1/content?page=1&limit=10',
          page: 0,
          prev: null,
        },
      });
    });
  });

  describe.only('findAll', () => {
    it('should throw model id not present in header', async () => {
      await expect(
        service.findAll(
          contentSeedData.project,
          undefined,
          {
            limit: 10,
            page: 0,
          },
          [],
          [],
        ),
      ).rejects.toThrow(new BadRequestException(['model id must be present in the header']));
    });

    it('should throw model not found', async () => {
      await expect(
        service.findAll(
          contentSeedData.project,
          'not_found',
          {
            limit: 10,
            page: 0,
          },
          [],
          [],
        ),
      ).rejects.toThrow(new NotFoundException(['model not found']));
    });

    it('should return an empty array of content', async () => {
      const result = await service.findAll(
        contentSeedData.project,
        'test_model_empty',
        {
          limit: 10,
          page: 0,
        },
        [],
        [],
      );
      expect(result).toStrictEqual({
        data: [],
        pagination: { has_more: false, limit: 10, next: null, page: 0, prev: null },
      });
    });

    it('should return an array of the first 10 elements', async () => {
      const result = await service.findAll(
        contentSeedData.project,
        'test_model_1',
        {
          limit: 10,
          page: 0,
        },
        [],
        [],
      );

      expect(result.data).toHaveLength(10);
      expect(result).toStrictEqual({
        data: contentSeedData.data.test_model_1.slice(0, 10).map((item) => ({
          ...item,
          created_at: expect.any(Date),
          updated_at: expect.any(Date),
        })),
        pagination: {
          has_more: true,
          limit: 10,
          next: 'http://localhost:8080/v1/content?page=1&limit=10',
          page: 0,
          prev: null,
        },
      });
    });

    it('should return an array of the second page of 10 elements', async () => {
      const result = await service.findAll(
        contentSeedData.project,
        'test_model_1',
        {
          limit: 10,
          page: 1,
        },
        [],
        [],
      );

      expect(result.data).toHaveLength(10);
      expect(result).toStrictEqual({
        data: contentSeedData.data.test_model_1.slice(10, 20).map((item) => ({
          ...item,
          created_at: expect.any(Date),
          updated_at: expect.any(Date),
        })),
        pagination: {
          has_more: true,
          limit: 10,
          next: 'http://localhost:8080/v1/content?page=2&limit=10',
          page: 1,
          prev: 'http://localhost:8080/v1/content?page=0&limit=10',
        },
      });
    });

    it('should return an array of the first 10 elements with relation and media', async () => {
      const result = await service.findAll(
        contentSeedData.project,
        'test_model_2',
        {
          limit: 10,
          page: 0,
        },
        [],
        [],
      );

      expect(result.data).toHaveLength(1);
      expect(result).toStrictEqual({
        data: contentSeedData.data.test_model_2.slice(0, 10).map((item) => ({
          ...item,
          id: expect.any(Number),
          single_media: [
            {
              id: 1,
              name: 'media_name',
              resource_name: 'media_test_1.png',
              description: 'media_description',
              media_type_id: 5,
              size: '26166',
              url: expect.any(String),
              created_at: expect.any(Date),
              updated_at: expect.any(Date),
            },
          ],
          multiple_media: [
            {
              id: 1,
              name: 'media_name',
              resource_name: 'media_test_1.png',
              description: 'media_description',
              media_type_id: 5,
              size: '26166',
              url: expect.any(String),
              created_at: expect.any(Date),
              updated_at: expect.any(Date),
            },
            {
              id: 2,
              name: 'media_name',
              resource_name: 'media_test_2.png',
              description: 'media_description',
              media_type_id: 5,
              size: '26166',
              url: expect.any(String),
              created_at: expect.any(Date),
              updated_at: expect.any(Date),
            },
          ],
          empty_media: [],
          relation_1xn: {
            label: 'text',
            values: [
              {
                id: expect.any(Number),
                number: 42,
                optional: null,
                text: 'strawberry kiwi',
                created_at: expect.any(Date),
                updated_at: expect.any(Date),
              },
            ],
          },
          relation_nxn: {
            label: 'text',
            values: [
              {
                id: expect.any(Number),
                number: 88,
                optional: null,
                text: 'apple blueberry',
                created_at: expect.any(Date),
                updated_at: expect.any(Date),
              },
            ],
          },
          created_at: expect.any(Date),
          updated_at: expect.any(Date),
        })),
        pagination: {
          has_more: false,
          limit: 10,
          next: null,
          page: 0,
          prev: null,
        },
      });
    });

    it('should throw sorting field not found', async () => {
      await expect(() =>
        service.findAll(
          contentSeedData.project,
          'test_model_1',
          {
            limit: 10,
            page: 0,
          },
          [
            {
              field: 'not_found',
              order: 'ASC',
            },
          ],
          [],
        ),
      ).rejects.toThrow(new UnprocessableEntityException(['not_found'], 'Sorting field not found in model fields'));
    });

    it('should return ASC sorted data', async () => {
      const result = await service.findAll(
        contentSeedData.project,
        'test_model_1',
        {
          limit: 10,
          page: 0,
        },
        [
          {
            field: 'number',
            order: 'ASC',
          },
        ],
        [],
      );

      expect(result.data).toHaveLength(10);
      expect(result).toStrictEqual({
        data: contentSeedData.data.test_model_1
          .sort((a, b) => a.number - b.number)
          .slice(0, 10)
          .map((item) => ({
            ...item,
            created_at: expect.any(Date),
            updated_at: expect.any(Date),
          })),
        pagination: {
          has_more: true,
          limit: 10,
          next: 'http://localhost:8080/v1/content?page=1&limit=10',
          page: 0,
          prev: null,
        },
      });
    });

    it('should return DESC sorted data', async () => {
      const result = await service.findAll(
        contentSeedData.project,
        'test_model_1',
        {
          limit: 10,
          page: 0,
        },
        [
          {
            field: 'number',
            order: 'DESC',
          },
        ],
        [],
      );

      expect(result.data).toHaveLength(10);
      expect(result).toStrictEqual({
        data: contentSeedData.data.test_model_1
          .sort((a, b) => b.number - a.number)
          .slice(0, 10)
          .map((item) => ({
            ...item,
            created_at: expect.any(Date),
            updated_at: expect.any(Date),
          })),
        pagination: {
          has_more: true,
          limit: 10,
          next: 'http://localhost:8080/v1/content?page=1&limit=10',
          page: 0,
          prev: null,
        },
      });
    });

    it('should throw filter not found', async () => {
      await expect(() =>
        service.findAll(
          contentSeedData.project,
          'test_model_1',
          {
            limit: 10,
            page: 0,
          },
          [],
          [
            {
              field: 'text',
              filter: 'not_found',
              value: 'test',
            },
          ],
        ),
      ).rejects.toThrow(new UnprocessableEntityException(['filter "not_found" not supported']));
    });

    it('should return first 10 elements with eq and ASC sort', async () => {
      const result = await service.findAll(
        contentSeedData.project,
        'test_model_1',
        {
          limit: 10,
          page: 0,
        },
        [
          {
            field: 'number',
            order: 'ASC',
          },
        ],
        [
          {
            field: 'text',
            filter: 'eq',
            value: 'watermelon kiwi',
          },
        ],
      );

      expect(result.data).toHaveLength(1);
      expect(result).toStrictEqual({
        data: contentSeedData.data.test_model_1
          .filter((item) => item.text === 'watermelon kiwi')
          .sort((a, b) => a.number - b.number)
          .slice(0, 10)
          .map((item) => ({
            ...item,
            created_at: expect.any(Date),
            updated_at: expect.any(Date),
          })),
        pagination: {
          has_more: false,
          limit: 10,
          next: null,
          page: 0,
          prev: null,
        },
      });
    });

    it('should return first 10 elements with neq and ASC sort', async () => {
      const result = await service.findAll(
        contentSeedData.project,
        'test_model_1',
        {
          limit: 10,
          page: 0,
        },
        [
          {
            field: 'number',
            order: 'ASC',
          },
        ],
        [
          {
            field: 'text',
            filter: 'neq',
            value: 'watermelon kiwi',
          },
        ],
      );

      expect(result.data).toHaveLength(10);
      expect(result).toStrictEqual({
        data: contentSeedData.data.test_model_1
          .filter((item) => item.text !== 'watermelon kiwi')
          .sort((a, b) => a.number - b.number)
          .slice(0, 10)
          .map((item) => ({
            ...item,
            created_at: expect.any(Date),
            updated_at: expect.any(Date),
          })),
        pagination: {
          has_more: true,
          limit: 10,
          next: 'http://localhost:8080/v1/content?page=1&limit=10',
          page: 0,
          prev: null,
        },
      });
    });

    it('should return first 10 elements with co and ASC sort', async () => {
      const result = await service.findAll(
        contentSeedData.project,
        'test_model_1',
        {
          limit: 10,
          page: 0,
        },
        [
          {
            field: 'number',
            order: 'ASC',
          },
        ],
        [
          {
            field: 'text',
            filter: 'co',
            value: 'banana',
          },
        ],
      );

      expect(result.data).toHaveLength(5);
      expect(result).toStrictEqual({
        data: contentSeedData.data.test_model_1
          .filter((item) => item.text.includes('banana'))
          .sort((a, b) => a.number - b.number)
          .slice(0, 10)
          .map((item) => ({
            ...item,
            created_at: expect.any(Date),
            updated_at: expect.any(Date),
          })),
        pagination: {
          has_more: false,
          limit: 10,
          next: null,
          page: 0,
          prev: null,
        },
      });
    });

    it('should return first 10 elements with sw and ASC sort', async () => {
      const result = await service.findAll(
        contentSeedData.project,
        'test_model_1',
        {
          limit: 10,
          page: 0,
        },
        [
          {
            field: 'number',
            order: 'ASC',
          },
        ],
        [
          {
            field: 'text',
            filter: 'sw',
            value: 'apple',
          },
        ],
      );

      expect(result.data).toHaveLength(3);
      expect(result).toStrictEqual({
        data: contentSeedData.data.test_model_1
          .filter((item) => item.text.startsWith('apple'))
          .sort((a, b) => a.number - b.number)
          .slice(0, 10)
          .map((item) => ({
            ...item,
            created_at: expect.any(Date),
            updated_at: expect.any(Date),
          })),
        pagination: {
          has_more: false,
          limit: 10,
          next: null,
          page: 0,
          prev: null,
        },
      });
    });

    it('should return first 10 elements with ew and ASC sort', async () => {
      const result = await service.findAll(
        contentSeedData.project,
        'test_model_1',
        {
          limit: 10,
          page: 0,
        },
        [
          {
            field: 'number',
            order: 'ASC',
          },
        ],
        [
          {
            field: 'text',
            filter: 'ew',
            value: 'orange',
          },
        ],
      );

      expect(result.data).toHaveLength(3);
      expect(result).toStrictEqual({
        data: contentSeedData.data.test_model_1
          .filter((item) => item.text.endsWith('orange'))
          .sort((a, b) => a.number - b.number)
          .slice(0, 10)
          .map((item) => ({
            ...item,
            created_at: expect.any(Date),
            updated_at: expect.any(Date),
          })),
        pagination: {
          has_more: false,
          limit: 10,
          next: null,
          page: 0,
          prev: null,
        },
      });
    });

    it('should return first 10 elements with ex = true and ASC sort', async () => {
      const result = await service.findAll(
        contentSeedData.project,
        'test_model_1',
        {
          limit: 10,
          page: 0,
        },
        [
          {
            field: 'number',
            order: 'ASC',
          },
        ],
        [
          {
            field: 'optional',
            filter: 'ex',
            value: 'true',
          },
        ],
      );

      expect(result.data).toHaveLength(2);
      expect(result).toStrictEqual({
        data: contentSeedData.data.test_model_1
          .filter((item) => item.optional !== null)
          .sort((a, b) => a.number - b.number)
          .slice(0, 10)
          .map((item) => ({
            ...item,
            created_at: expect.any(Date),
            updated_at: expect.any(Date),
          })),
        pagination: {
          has_more: false,
          limit: 10,
          next: null,
          page: 0,
          prev: null,
        },
      });
    });

    it('should return first 10 elements with ex = false and ASC sort', async () => {
      const result = await service.findAll(
        contentSeedData.project,
        'test_model_1',
        {
          limit: 10,
          page: 0,
        },
        [
          {
            field: 'number',
            order: 'ASC',
          },
        ],
        [
          {
            field: 'optional',
            filter: 'ex',
            value: 'false',
          },
        ],
      );

      expect(result.data).toHaveLength(10);
      expect(result).toStrictEqual({
        data: contentSeedData.data.test_model_1
          .filter((item) => item.optional === null)
          .sort((a, b) => a.number - b.number)
          .slice(0, 10)
          .map((item) => ({
            ...item,
            created_at: expect.any(Date),
            updated_at: expect.any(Date),
          })),
        pagination: {
          has_more: true,
          limit: 10,
          next: 'http://localhost:8080/v1/content?page=1&limit=10',
          page: 0,
          prev: null,
        },
      });
    });

    it('should return first 10 elements with gt and ASC SORT', async () => {
      const result = await service.findAll(
        contentSeedData.project,
        'test_model_1',
        {
          limit: 10,
          page: 0,
        },
        [
          {
            field: 'number',
            order: 'ASC',
          },
        ],
        [
          {
            field: 'number',
            filter: 'gt',
            value: 5,
          },
        ],
      );

      expect(result.data).toHaveLength(10);
      expect(result).toStrictEqual({
        data: contentSeedData.data.test_model_1
          .sort((a, b) => a.number - b.number)
          .filter((item) => item.number > 5)
          .slice(0, 10)
          .map((item) => ({
            ...item,
            created_at: expect.any(Date),
            updated_at: expect.any(Date),
          })),
        pagination: {
          has_more: true,
          limit: 10,
          next: 'http://localhost:8080/v1/content?page=1&limit=10',
          page: 0,
          prev: null,
        },
      });
    });

    it('should return first 10 elements with gte and ASC sort', async () => {
      const result = await service.findAll(
        contentSeedData.project,
        'test_model_1',
        {
          limit: 10,
          page: 0,
        },
        [
          {
            field: 'number',
            order: 'ASC',
          },
        ],
        [
          {
            field: 'number',
            filter: 'gte',
            value: 28,
          },
        ],
      );

      expect(result.data).toHaveLength(10);
      expect(result).toStrictEqual({
        data: contentSeedData.data.test_model_1
          .sort((a, b) => a.number - b.number)
          .filter((item) => item.number >= 28)
          .slice(0, 10)
          .map((item) => ({
            ...item,
            created_at: expect.any(Date),
            updated_at: expect.any(Date),
          })),
        pagination: {
          has_more: true,
          limit: 10,
          next: 'http://localhost:8080/v1/content?page=1&limit=10',
          page: 0,
          prev: null,
        },
      });
    });

    it('should return first 10 elements with lt and ASC sort', async () => {
      const result = await service.findAll(
        contentSeedData.project,
        'test_model_1',
        {
          limit: 10,
          page: 0,
        },
        [
          {
            field: 'number',
            order: 'ASC',
          },
        ],
        [
          {
            field: 'number',
            filter: 'lt',
            value: 35,
          },
        ],
      );

      expect(result.data).toHaveLength(6);
      expect(result).toStrictEqual({
        data: contentSeedData.data.test_model_1
          .sort((a, b) => a.number - b.number)
          .filter((item) => item.number < 35)
          .slice(0, 10)
          .map((item) => ({
            ...item,
            created_at: expect.any(Date),
            updated_at: expect.any(Date),
          })),
        pagination: {
          has_more: false,
          limit: 10,
          next: null,
          page: 0,
          prev: null,
        },
      });
    });

    it('should return first 10 elements with lte and ASC sort', async () => {
      const result = await service.findAll(
        contentSeedData.project,
        'test_model_1',
        {
          limit: 10,
          page: 0,
        },
        [
          {
            field: 'number',
            order: 'ASC',
          },
        ],
        [
          {
            field: 'number',
            filter: 'lte',
            value: 35,
          },
        ],
      );

      expect(result.data).toHaveLength(7);
      expect(result).toStrictEqual({
        data: contentSeedData.data.test_model_1
          .sort((a, b) => a.number - b.number)
          .filter((item) => item.number <= 35)
          .slice(0, 10)
          .map((item) => ({
            ...item,
            created_at: expect.any(Date),
            updated_at: expect.any(Date),
          })),
        pagination: {
          has_more: false,
          limit: 10,
          next: null,
          page: 0,
          prev: null,
        },
      });
    });
  });

  describe.only('findOne', () => {
    it('should throw model id not present in header', async () => {
      await expect(service.findOne(contentSeedData.project, undefined, 1)).rejects.toThrow(
        new BadRequestException(['model id must be present in the header']),
      );
    });

    it('should throw model not found', async () => {
      await expect(service.findOne(contentSeedData.project, 'not_found', 1)).rejects.toThrow(
        new NotFoundException(['model not found']),
      );
    });

    it('should throw content not found', async () => {
      await expect(service.findOne(contentSeedData.project, 'test_model_1', 999)).rejects.toThrow(
        new NotFoundException(['content not found']),
      );
    });

    it('should return content', async () => {
      const result = await service.findOne(contentSeedData.project, 'test_model_1', 1);
      expect(result).toStrictEqual({
        ...contentSeedData.data.test_model_1.find((item) => item.id === 1),
        created_at: expect.any(Date),
        updated_at: expect.any(Date),
      });
    });

    it('should return content with relation and media', async () => {
      const result = await service.findOne(contentSeedData.project, 'test_model_2', 1);

      expect(result).toStrictEqual({
        ...contentSeedData.data.test_model_2[0],
        id: expect.any(Number),
        single_media: [
          {
            id: 1,
            name: 'media_name',
            resource_name: 'media_test_1.png',
            description: 'media_description',
            media_type_id: 5,
            size: '26166',
            url: expect.any(String),
            created_at: expect.any(Date),
            updated_at: expect.any(Date),
          },
        ],
        multiple_media: [
          {
            id: 1,
            name: 'media_name',
            resource_name: 'media_test_1.png',
            description: 'media_description',
            media_type_id: 5,
            size: '26166',
            url: expect.any(String),
            created_at: expect.any(Date),
            updated_at: expect.any(Date),
          },
          {
            id: 2,
            name: 'media_name',
            resource_name: 'media_test_2.png',
            description: 'media_description',
            media_type_id: 5,
            size: '26166',
            url: expect.any(String),
            created_at: expect.any(Date),
            updated_at: expect.any(Date),
          },
        ],
        empty_media: [],
        relation_1xn: {
          label: 'text',
          values: [
            {
              id: expect.any(Number),
              number: 42,
              optional: null,
              text: 'strawberry kiwi',
              created_at: expect.any(Date),
              updated_at: expect.any(Date),
            },
          ],
        },
        relation_nxn: {
          label: 'text',
          values: [
            {
              id: expect.any(Number),
              number: 88,
              optional: null,
              text: 'apple blueberry',
              created_at: expect.any(Date),
              updated_at: expect.any(Date),
            },
          ],
        },
        created_at: expect.any(Date),
        updated_at: expect.any(Date),
      });
    });
  });

  describe('create', () => {
    it.todo('should throw model id not present in header');

    it('should throw model not found', async () => {
      await expect(service.create(getConnection(), contentSeedData.project, 999, {})).rejects.toThrow(
        new NotFoundException(['model not found']),
      );
    });

    it('should throw validation error', async () => {
      await expect(service.create(getConnection(), contentSeedData.project, 1, {})).rejects.toThrow(
        new BadRequestException([]),
      );
    });

    it('should create content', async () => {
      const result = await service.create(getConnection(), contentSeedData.project, 3, {
        text: 'test',
        number: 77,
        optional: null,
      });

      expect(result).toStrictEqual({
        id: expect.any(Number),
        text: 'test',
        created_at: expect.any(Date),
        updated_at: expect.any(Date),
      });
    });
  });

  describe('update', () => {
    it('should throw model id not present in header', async () => {
      await expect(service.update(getConnection(), contentSeedData.project, undefined, 1, {})).rejects.toThrow(
        new BadRequestException(['model id must be present in the header']),
      );
    });

    it('should throw model not found', async () => {
      await expect(service.update(getConnection(), contentSeedData.project, 999, 1, {})).rejects.toThrow(
        new NotFoundException(['model not found']),
      );
    });

    it('should throw content not found', async () => {
      await expect(service.update(getConnection(), contentSeedData.project, 3, 999, {})).rejects.toThrow(
        new NotFoundException(['content not found']),
      );
    });

    it('should throw content id must be a number', async () => {
      await expect(
        service.update(getConnection(), contentSeedData.project, 3, 'test' as unknown as number, {}),
      ).rejects.toThrow(new BadRequestException(['content id must be a number']));
    });

    it('should throw validation error', async () => {
      await expect(service.update(getConnection(), contentSeedData.project, 3, 1, {})).rejects.toThrow(
        new BadRequestException([]),
      );
    });

    it('should update content', async () => {
      const result = await service.update(getConnection(), contentSeedData.project, 3, 1, {
        text: 'test',
      });

      expect(result).toStrictEqual({
        id: 1,
        text: 'test',
        created_at: expect.any(Date),
        updated_at: expect.any(Date),
      });
    });
  });

  describe('remove', () => {
    it('should throw model id not present in header', async () => {
      await expect(service.remove(getConnection(), contentSeedData.project, undefined, 1)).rejects.toThrow(
        new BadRequestException(['model id must be present in the header']),
      );
    });

    it('should throw model not found', async () => {
      await expect(service.remove(getConnection(), contentSeedData.project, 999, 1)).rejects.toThrow(
        new NotFoundException(['model not found']),
      );
    });

    it('should throw content not found', async () => {
      await expect(service.remove(getConnection(), contentSeedData.project, 3, 999)).rejects.toThrow(
        new NotFoundException(['content not found']),
      );
    });

    it('should remove content', async () => {
      const result = await service.remove(getConnection(), contentSeedData.project, 3, 1);

      expect(result).toStrictEqual({
        id: 1,
        text: 'test',
        created_at: expect.any(Date),
        updated_at: expect.any(Date),
      });

      await expect(service.findOne(contentSeedData.project, 'test_model_3', 1)).rejects.toThrow(
        new NotFoundException(['content not found']),
      );
    });
  });
});
