import * as migration_20261230_185516_initial from './20261230_185516_initial';
import * as migration_20261230_221624_addresses from './20261230_221624_addresses';

export const migrations = [
  {
    up: migration_20261230_185516_initial.up,
    down: migration_20261230_185516_initial.down,
    name: '20261230_185516_initial',
  },
  {
    up: migration_20261230_221624_addresses.up,
    down: migration_20261230_221624_addresses.down,
    name: '20261230_221624_addresses'
  },
];
