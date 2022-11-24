import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import knex, { Knex } from 'knex';
import { isEqual } from 'lodash';
import constants from 'src/constants';
import { Project } from 'src/projects/entities/project.entity';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private _connection: Knex;
  private _tenants = new Map<number, Knex>();

  constructor(private readonly configService: ConfigService) {}

  get connection(): Knex {
    return this._connection;
  }

  getTenant(id: number): Knex {
    return this._tenants.get(id);
  }

  /**
   * Start the connection with main and tenants databases.
   */
  async onModuleInit() {
    this._connection = knex({
      client: 'pg',
      connection: this._getMainConfig(),

      pool: { min: 0, max: 7 },
    });

    const projects: Project[] = await this._connection(
      constants.database.tables.main.projects,
    ).select('*');

    projects.forEach((project) => {
      const connection = knex({
        client: 'pg',
        connection: this._getTenantConfig(project.key),
      });

      this._tenants.set(project.id, connection);
    });
  }

  /**
   * Ends the connection with main database.
   */
  onModuleDestroy() {
    this._connection.destroy();
    this._tenants.forEach((tenant) => tenant.destroy());
    this._tenants.clear();
  }

  /**
   * Creates initial tables in a project database.
   *
   * @param knex Knex instance
   */
  private async _createInitialTables(knex: Knex) {
    await knex.schema.createTable('media', (table) => {
      table.increments('id').primary();
      table.string('name', 255).notNullable();
      table.string('path').notNullable().unique();
      table.string('description', 255).notNullable();
      table.timestamps(false, true);
    });

    await knex.schema.createTable('sections', (table) => {
      table.increments('id').primary();
      table.string('logical_name', 255).notNullable();
      table.string('physical_name', 255).notNullable().unique();
      table.timestamps(false, true);
    });

    await knex.schema.createTable('models', (table) => {
      table.increments('id').primary();
      table.string('logical_name', 255).notNullable();
      table.string('physical_name', 255).notNullable().unique();
      table.string('description', 255).notNullable();
      table.integer('section_id').unsigned().notNullable();
      table
        .foreign('section_id')
        .references('id')
        .inTable('sections')
        .onDelete('CASCADE');
      table.timestamps(false, true);
    });

    await knex.schema.createTable('model_fields', (table) => {
      table.increments('id').primary();
      table.string('logical_name', 255).notNullable();
      table.string('physical_name', 255).notNullable();
      table.integer('type').unsigned().notNullable();
      table.integer('model_id').unsigned().notNullable();
      table
        .foreign('model_id')
        .references('id')
        .inTable('models')
        .onDelete('CASCADE');
      table.boolean('required').notNullable().defaultTo(false);
      table.timestamps(false, true);
      table.unique(['model_id', 'physical_name']);
    });
  }

  /**
   * Creates a project database.
   *
   * @param databaseName Database name
   */
  async createProjectDatabase(id: number, databaseName: string) {
    await this._connection.raw(`CREATE DATABASE "${databaseName}"`);
    const tenant = knex({
      client: 'pg',
      connection: this._getTenantConfig(databaseName),
    });

    this._createInitialTables(tenant);
    this._tenants.set(id, tenant);
  }

  /**
   * Drops a project database.
   *
   * @param databaseName Database name
   */
  async removeProjectDatabase(id: number) {
    const [project] = await this.connection<Project>(
      constants.database.tables.main.projects,
    ).where({ id });

    if (!project) return false;

    try {
      this.getTenant(id).destroy();
      this._tenants.delete(id);
      await this._connection.raw(`DROP DATABASE "${project.key}"`);
    } catch (err) {
      return false;
    }
    return true;
  }

  /**
   * Returns the main database configuration.
   *
   * @returns Database configuration for main database.
   */
  _getMainConfig = (): any => {
    const connectionConfig = {};

    console.log(
      `Try to connect to database: ${this.configService.get<string>(
        'database.host',
      )}`,
    );

    connectionConfig['host'] = this.configService.get<string>('database.host');
    connectionConfig['user'] = this.configService.get<string>('database.user');
    connectionConfig['password'] =
      this.configService.get<string>('database.password');
    connectionConfig['database'] =
      this.configService.get<string>('database.name');

    if (
      isEqual(this.configService.get<string>('env'), 'production') ||
      isEqual(this.configService.get<string>('env'), 'staging')
    ) {
      connectionConfig['ssl'] = {
        ca: this.configService.get<string>('database.certificate'),
      };
    }

    return connectionConfig;
  };

  /**
   * Returns the tenant connection config.
   *
   * @param databaseName Tenant database name.
   * @returns Tenant database configuration.
   */
  _getTenantConfig = (databaseName: string): any => {
    const connectionConfig = {};

    connectionConfig['host'] = this.configService.get<string>('database.host');
    connectionConfig['user'] = this.configService.get<string>('database.user');
    connectionConfig['password'] =
      this.configService.get<string>('database.password');
    connectionConfig['database'] = databaseName;

    if (
      isEqual(this.configService.get<string>('env'), 'production') ||
      isEqual(this.configService.get<string>('env'), 'staging')
    ) {
      connectionConfig['ssl'] = {
        ca: this.configService.get<string>('database.certificate'),
      };
    }

    return connectionConfig;
  };

  async getProjectDb(
    projectPhysicalName: string,
    adminId: number,
  ): Promise<Knex> {
    const [project] = await this.connection(
      constants.database.tables.main.projects,
    )
      .select('*')
      .join('project_admins', 'project_admins.project_id', 'projects.id')
      .where('project_admins.admin_id', adminId)
      .where('projects.physical_name', projectPhysicalName);

    if (!project) return null;

    return this.getTenant(project.id);
  }
}
