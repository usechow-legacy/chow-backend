import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Headers,
  UseGuards,
} from '@nestjs/common';
import { Action } from '../ability/ability.factory';
import { Project } from '../projects/entities/project.entity';
import { CheckAbilities } from '../ability/abilities.decorator';
import { ContentService } from './content.service';
import { AtGuard } from 'src/auth/guards';
import { AdminDecorator } from 'src/utils/admin.decorator';

@Controller('content')
export class ContentController {
  constructor(private readonly contentService: ContentService) {}

  @Get()
  @UseGuards(AtGuard)
  @CheckAbilities({ action: Action.ReadAll, subject: Project })
  findAll(
    @AdminDecorator('id') adminId: number,
    @Headers('project') project: string,
    @Headers('model') model: number,
  ) {
    return this.contentService.findAll(adminId, project, model);
  }
}
