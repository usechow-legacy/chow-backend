export default {
  database: {
    template: 'tenant_template',
    tables: {
      main: {
        admins: 'admins',
        projects: 'projects',
        project_admins: 'project_admins',
        reset_passwords: 'reset_passwords',
        verification_codes: 'verification_codes',
      },
      tenant: {
        model_fields: 'model_fields',
      },
    },
  },
};
