import * as migration_20261124_072117_initial from './20261124_072117_initial';
import * as migration_20261126_082052_media_centre from './20261126_082052_media_centre';
import * as migration_20261126_144527_media_centre_categories from './20261126_144527_media_centre_categories';
import * as migration_20261207_084732_ai_agent_leads from './20261207_084732_ai_agent_leads';

export const migrations = [
  {
    up: migration_20261124_072117_initial.up,
    down: migration_20261124_072117_initial.down,
    name: '20261124_072117_initial',
  },
  {
    up: migration_20261126_082052_media_centre.up,
    down: migration_20261126_082052_media_centre.down,
    name: '20261126_082052_media_centre',
  },
  {
    up: migration_20261126_144527_media_centre_categories.up,
    down: migration_20261126_144527_media_centre_categories.down,
    name: '20261126_144527_media_centre_categories',
  },
  {
    up: migration_20261207_084732_ai_agent_leads.up,
    down: migration_20261207_084732_ai_agent_leads.down,
    name: '20261207_084732_ai_agent_leads'
  },
];
