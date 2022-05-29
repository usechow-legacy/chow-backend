import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { CreateAdminDto } from './dto/create-admin.dto';
import { FindOneResponseDto } from './dto/findOne.response.dto';
import { UpdateAdminDto } from './dto/update-admin.dto';
import { Admin } from './entities/admin.entity';

@Injectable()
export class AdminService {
  constructor(private readonly databaseService: DatabaseService) {}

  create(createAdminDto: CreateAdminDto) {
    return 'This action adds a new admin';
  }

  findAll() {
    return `This action returns all admin`;
  }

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
