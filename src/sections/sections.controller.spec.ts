import { Test, TestingModule } from '@nestjs/testing';
import { SectionsController } from './sections.controller';
import { DatabaseService } from 'src/database/database.service';
import { ConfigService } from '@nestjs/config';
import { SectionsService } from './sections.service';

describe('SectionsController', () => {
  let controller: SectionsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SectionsController],
      providers: [SectionsService, DatabaseService, ConfigService],
    }).compile();

    controller = module.get<SectionsController>(SectionsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
