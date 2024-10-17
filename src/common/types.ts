import { Project } from 'src/projects/entities';

export type RequestWithProjectAndEntityType = Request & { project: Project; params: { entity_type: EntityTypes } };

export type EntityTypes = 'models' | 'pages';
