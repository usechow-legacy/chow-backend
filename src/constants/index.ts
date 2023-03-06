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
        logos: 'logos',
        tokens: 'tokens',
      },
      tenant: {
        models: 'models',
        model_fields: 'model_fields',
        sections: 'sections',
        media: 'media',
        media_filetypes: 'media_filetypes',
      },
    },
  },
};
