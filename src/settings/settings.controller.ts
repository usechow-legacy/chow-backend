import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { SettingsService } from './settings.service';
import { AtGuard } from 'src/auth/guards';
import { AdminDecorator } from 'src/utils/admin.decorator';
import { CreateApiKeyDto } from './dto/create-api-key.dto';

@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get('api-keys/:projectPhysicalName')
  @UseGuards(AtGuard)
  findAllApiKey(@AdminDecorator('id') adminId: number, @Param('projectPhysicalName') projectPhysicalName: string) {
    return this.settingsService.findAllApiKey(adminId, projectPhysicalName);
  }

  @Post('api-keys/:projectPhysicalName')
  @UseGuards(AtGuard)
  createApiKey(
    @AdminDecorator('id') adminId: number,
    @Param('projectPhysicalName') projectPhysicalName: string,
    @Body() body: CreateApiKeyDto,
  ) {
    return this.settingsService.createApiKey(adminId, projectPhysicalName, body);
  }

  @Patch('api-keys/:projectPhysicalName/:id')
  @UseGuards(AtGuard)
  updateApiKey(@Param('id') apiKeyId: number, @Body() body: CreateApiKeyDto) {
    return this.settingsService.updateApiKey(+apiKeyId, body);
  }

  @Delete('api-keys/:projectPhysicalName/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AtGuard)
  removeApiKey(
    @AdminDecorator('id') adminId: number,
    @Param('projectPhysicalName') projectPhysicalName: string,
    @Param('id') apiKeyId: number,
  ) {
    return this.settingsService.removeApiKey(projectPhysicalName, adminId, +apiKeyId);
  }
}
