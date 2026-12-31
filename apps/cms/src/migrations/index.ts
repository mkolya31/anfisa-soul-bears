import * as migration_20261230_185516_initial from './20261230_185516_initial';
import * as migration_20261230_221307_order from './20261230_221307_order';
import * as migration_20261230_221624_addresses from './20261230_221624_addresses';
import * as migration_20261230_222209_album from './20261230_222209_album';
import * as migration_20261231_082742_detail from './20261231_082742_detail';
import * as migration_20261231_083549_examples from './20261231_083549_examples';

export const migrations = [
  {
    up: migration_20261230_185516_initial.up,
    down: migration_20261230_185516_initial.down,
    name: '20261230_185516_initial',
  },
  {
    up: migration_20261230_221307_order.up,
    down: migration_20261230_221307_order.down,
    name: '20261230_221307_order',
  },
  {
    up: migration_20261230_221624_addresses.up,
    down: migration_20261230_221624_addresses.down,
    name: '20261230_221624_addresses',
  },
  {
    up: migration_20261230_222209_album.up,
    down: migration_20261230_222209_album.down,
    name: '20261230_222209_album',
  },
  {
    up: migration_20261231_082742_detail.up,
    down: migration_20261231_082742_detail.down,
    name: '20261231_082742_detail',
  },
  {
    up: migration_20261231_083549_examples.up,
    down: migration_20261231_083549_examples.down,
    name: '20261231_083549_examples'
  },
];
