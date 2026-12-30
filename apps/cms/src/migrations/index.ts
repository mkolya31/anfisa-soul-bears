import * as migration_20261230_185516_initial from './20261230_185516_initial';

export const migrations = [
  {
    up: migration_20261230_185516_initial.up,
    down: migration_20261230_185516_initial.down,
    name: '20261230_185516_initial'
  },
];
