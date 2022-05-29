import {
  Controller,
  Get,
  Body,
  Patch,
  Param,
  Delete,
  NotFoundException,
  UseGuards,
} from '@nestjs/common';
import { CheckAbilities } from '../ability/abilities.decorator';
import AdminsAuthorizationsGuard from './admins.authorization.guard';
import { JwtAuthGuard } from '../auth/jwtAuth.guard';
import { AdminService } from './admin.service';
import { FindOneResponseDto } from './dto/findOne.response.dto';
import { UpdateAdminDto } from './dto/update-admin.dto';
import { Admin } from './entities/admin.entity';
import { Action } from 'src/ability/ability.factory';

@Controller('admins')
export class AdminController {
  constructor(private adminService: AdminService) {}

  /**
   * Returns user found by id.
   *
   * @param id User id
   * @returns Found user
   */
  @Get(':id')
  @UseGuards(JwtAuthGuard, AdminsAuthorizationsGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Admin })
  async findOne(@Param('id') id: string): Promise<FindOneResponseDto> {
    const admin = await this.adminService.findOne(+id);
    if (!admin) {
      throw new NotFoundException();
    }

    return admin;
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, AdminsAuthorizationsGuard)
  @CheckAbilities({ action: Action.Update, subject: Admin })
  update(@Param('id') id: string, @Body() updateAdminDto: UpdateAdminDto) {
    return this.adminService.update(+id, updateAdminDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, AdminsAuthorizationsGuard)
  @CheckAbilities({ action: Action.Update, subject: Admin })
  remove(@Param('id') id: string) {
    return this.adminService.remove(+id);
  }
}
