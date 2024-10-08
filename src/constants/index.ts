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
        media_types: 'media_types',
        tokens: 'tokens',
        api_keys: 'api_keys',
        invites: 'invites',
      },
      tenant: {
        models: 'models',
        pages: 'pages',
        model_fields: 'model_fields',
        page_fields: 'page_fields',
        sections: 'sections',
        relation_definitions: 'relation_definitions',
        relations: 'relations',
        media: 'media',
      },
    },
  },
  mail: {
    transactional: {
      betaAccepted: 'clwajc13n00shrwcjcgysz52e',
      verifyAccount: 'clwao8gil01k553nqnb05y6bt',
      accountVerified: 'cm0ccd47s00grw2szgvamh4nt',
      forgotPassword: 'cm0bicg4702en44c5yp4r5pru',
      passwordUpdated: 'cm0bj3kec00cmbgo5b4ho65cu',
      invites: {
        sendInvite: 'cm1sdfjj9010blgfokxa6uzyr',
      },
    },
  },
};
