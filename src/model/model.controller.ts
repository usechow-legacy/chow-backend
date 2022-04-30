import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { ModelService } from './model.service';
import { CreateModelDto } from './dto/create-model.dto';
import { UpdateModelDto } from './dto/update-model.dto';

@Controller('model')
export class ModelController {
  constructor(private readonly modelService: ModelService) {}

  @Post()
  create(@Body() createModelDto: CreateModelDto) {
    return this.modelService.create(createModelDto);
  }

  @Get()
  findAll() {
    return this.modelService.findAll();
  }

  @Get(':physicName')
  findOne(@Param('physicName') physicName: string) {
    return this.modelService.findOne(physicName);
  }

  @Patch(':physicName')
  update(
    @Param('physicName') physicName: string,
    @Body() updateModelDto: UpdateModelDto,
  ) {
    return this.modelService.update(physicName, updateModelDto);
  }

  @Delete(':physicName')
  remove(@Param('physicName') physicName: string) {
    return this.modelService.remove(physicName);
  }
}
