import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { FindOneResponseDto } from './dto/findOne.response.dto';
import { UpdateAdminDto } from './dto/update-admin.dto';

@Injectable()
export class AdminsService {
  constructor(private readonly databaseService: DatabaseService) {}

  async findOne(id: number): Promise<FindOneResponseDto | null> {
    const data = await this.databaseService.connection('admins').where({ id });
    const admin = data[0];

    if (!admin) {
      throw new NotFoundException();
    }

    const { hash, ...response } = admin;

    return response;
  }

  update(id: number, updateAdminDto: UpdateAdminDto) {
    return `This action updates a #${id} admin`;
  }

  remove(id: number) {
    return `This action removes a #${id} admin`;
  }
}
