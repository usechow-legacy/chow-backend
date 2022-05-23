import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ModelModule } from './model/model.module';
import { DatabaseModule } from './database/database.module';
import { ContentModule } from './content/content.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { AdminModule } from './admin/admin.module';
import { ProjectsModule } from './projects/projects.module';
import configuration from '../config/configuration';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: 'env/.env',
      load: [configuration],
      isGlobal: true,
    }),
    ModelModule,
    ContentModule,
    DatabaseModule,
    UsersModule,
    AuthModule,
    AdminModule,
    ProjectsModule,
  ],
})
export class AppModule {}
