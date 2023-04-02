import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { SettingsService } from './settings.service';
import { AtGuard } from 'src/auth/guards';
import { AdminDecorator } from 'src/utils/admin.decorator';

@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  // API Keys

  // Only allow to get all api keys of one project at time
  @Get('apikeys/:projectPhysicalName')
  @UseGuards(AtGuard)
  apikeys_findAll(
    @AdminDecorator('id') adminId: number,
    @Param('projectPhysicalName') projectPhysicalName: string,
  ) {
    return this.settingsService.apikeys_findAll(adminId, projectPhysicalName);
  }

  @Post('apikeys/:projectPhysicalName')
  @UseGuards(AtGuard)
  apikeys_create(
    @AdminDecorator('id') adminId: number,
    @Param('projectPhysicalName') projectPhysicalName: string,
  ) {
    return this.settingsService.apikeys_create(adminId, projectPhysicalName);
  }

  @Delete('apikeys/:projectPhysicalName/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AtGuard)
  apikeys_remove(
    @AdminDecorator('id') adminId: number,
    @Param('projectPhysicalName') projectPhysicalName: string,
    @Param('id') apiKeyId: number,
  ) {
    return this.settingsService.apikeys_remove(
      projectPhysicalName,
      adminId,
      +apiKeyId,
    );
  }
  ///////////////////////////////
}
