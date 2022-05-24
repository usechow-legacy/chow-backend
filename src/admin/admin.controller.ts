import { ForbiddenError } from '@casl/ability';
import {
  Controller,
  Get,
  Body,
  Patch,
  Param,
  Delete,
  NotFoundException,
  ForbiddenException,
  UseGuards,
} from '@nestjs/common';
import { CheckAbilities } from 'src/ability/abilities.decorator';
import { AbilitiesGuard } from 'src/ability/abilities.guard';
import { AbilityFactory, Action } from 'src/ability/ability.factory';
import { JwtAuthGuard } from 'src/auth/jwtAuth.guard';
import { AdminService } from './admin.service';
import { FindOneResponseDto } from './dto/findOne.response.dto';
import { UpdateAdminDto } from './dto/update-admin.dto';
import { Admin } from './entities/admin.entity';

@Controller('admins')
export class AdminController {
  constructor(
    private adminService: AdminService,
    private abilityFactory: AbilityFactory,
  ) {}

  @Get()
  findAll() {
    return this.adminService.findAll();
  }

  /**
   * Returns user found by id.
   *
   * @param id User id
   * @returns Found user
   */
  @Get(':id')
  @UseGuards(JwtAuthGuard, AbilitiesGuard)
  @CheckAbilities({ action: Action.Read, subject: Admin })
  async findOne(@Param('id') id: string): Promise<FindOneResponseDto> {
    const ability = this.abilityFactory.defineAbility({});
    const isAllowed = ability.can(Action.Read, Admin);

    if (!isAllowed) {
      throw new ForbiddenException();
    }

    const admin = await this.adminService.findOne(+id);
    if (!admin) {
      throw new NotFoundException();
    }

    return admin;
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, AbilitiesGuard)
  @CheckAbilities({ action: Action.Update, subject: Admin })
  update(@Param('id') id: string, @Body() updateAdminDto: UpdateAdminDto) {
    return this.adminService.update(+id, updateAdminDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.adminService.remove(+id);
  }
}
