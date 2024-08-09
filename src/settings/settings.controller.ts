import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { SettingsService } from './settings.service';
import { AtGuard } from 'src/auth/guards';
import { AdminDecorator } from 'src/utils/admin.decorator';
import { CreateApiKeyDto } from './dto/create-api-key.dto';
import { ProjectGuard } from 'src/projects/guards';
import { ProjectDecorator, ProjectDecoratorType } from 'src/utils/project.decorator';

@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get('api-keys/:projectPhysicalName')
  @UseGuards(AtGuard)
  findAllApiKey(@AdminDecorator('id') adminId: number, @Param('projectPhysicalName') projectPhysicalName: string) {
    return this.settingsService.findAllApiKey(adminId, projectPhysicalName);
  }

  @Post('api-keys/:project')
  @UseGuards(AtGuard, ProjectGuard)
  createApiKey(
    @AdminDecorator('id') adminId: number,
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Body() body: CreateApiKeyDto,
  ) {
    return this.settingsService.createApiKey(adminId, project, body);
  }

  @Patch('api-keys/:project/:id')
  @UseGuards(AtGuard, ProjectGuard)
  updateApiKey(@Param('id') apiKeyId: number, @Body() body: CreateApiKeyDto) {
    return this.settingsService.updateApiKey(+apiKeyId, body);
  }

  @Delete('api-keys/:project/:id')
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
