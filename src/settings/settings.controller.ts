import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { AtGuard } from 'src/auth/guards';
import { ProjectGuard } from 'src/projects/guards';
import { AdminDecorator } from 'src/utils/admin.decorator';
import { ProjectDecorator, ProjectDecoratorType } from 'src/utils/project.decorator';
import { CreateApiKeyDto } from './dto/create-api-key.dto';
import { SettingsService } from './settings.service';

@Controller(':project/settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get('api-keys')
  @UseGuards(AtGuard, ProjectGuard)
  findAllApiKey(@ProjectDecorator() { project }: ProjectDecoratorType) {
    return this.settingsService.findAllApiKey(project);
  }

  @Post('api-keys')
  @UseGuards(AtGuard, ProjectGuard)
  createApiKey(@ProjectDecorator() { project }: ProjectDecoratorType, @Body() body: CreateApiKeyDto) {
    return this.settingsService.createApiKey(project, body);
  }

  @Patch('api-keys/:id')
  @UseGuards(AtGuard, ProjectGuard)
  updateApiKey(
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('id') apiKeyId: number,
    @Body() body: CreateApiKeyDto,
  ) {
    return this.settingsService.updateApiKey(project, +apiKeyId, body);
  }

  @Delete('api-keys/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AtGuard, ProjectGuard)
  removeApiKey(
    @AdminDecorator('id') adminId: number,
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('id') apiKeyId: number,
  ) {
    return this.settingsService.removeApiKey(project, adminId, +apiKeyId);
  }
}
