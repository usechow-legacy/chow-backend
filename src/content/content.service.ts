import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class ContentService {
  constructor(private database: DatabaseService) {}
}
