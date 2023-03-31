import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { SettingsService } from './settings.service';

@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  // API Keys

  // Only allow to get all api keys of one project at time
  @Get('apikeys/:projectPhysicalName')
  apikeys_findAll(@Param('projectPhysicalName') projectPhysicalName: string) {
    return this.settingsService.apikeys_findAll(projectPhysicalName);
  }

  @Post('apikeys/:projectPhysicalName')
  apikeys_create(@Param('projectPhysicalName') projectPhysicalName: string) {
    return this.settingsService.apikeys_create(projectPhysicalName);
  }

  @Delete('apikeys/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  apikeys_remove(@Param('id') apiKeyId: string) {
    return this.settingsService.apikeys_remove(apiKeyId);
  }
  ///////////////////////////////
}
