import type { CampaignMapId, MapDef } from '../types';

export const MAP_ORDER: CampaignMapId[] = ['jungle_river', 'tar_pit_canyon', 'volcano_peak'];

export const MAPS: Record<CampaignMapId, MapDef> = {
  jungle_river: {
    id: 'jungle_river',
    name: 'Jungle River',
    subtitle: '8 Waves • Beginner',
    theme: 'jungle',
    startingAmber: { sunny: 210, volcano: 165 },
    cavePositions: [{ x: 108, y: 205 }],
    nestPos: { x: 1152, y: 505 },
    paths: [
      [
        { x: 108, y: 205 },
        { x: 290, y: 185 },
        { x: 465, y: 235 },
        { x: 515, y: 390 },
        { x: 350, y: 515 },
        { x: 550, y: 590 },
        { x: 785, y: 525 },
        { x: 830, y: 280 },
        { x: 1015, y: 270 },
        { x: 1065, y: 455 },
        { x: 1152, y: 505 },
      ],
    ],
    pads: [
      { id: 'jr_1', x: 255, y: 278 },
      { id: 'jr_2', x: 395, y: 315 },
      { id: 'jr_3', x: 235, y: 435 },
      { id: 'jr_4', x: 495, y: 495 },
      { id: 'jr_5', x: 645, y: 455 },
      { id: 'jr_6', x: 650, y: 270 },
      { id: 'jr_7', x: 735, y: 185 },
      { id: 'jr_8', x: 935, y: 380 },
      { id: 'jr_9', x: 950, y: 555 },
      { id: 'jr_10', x: 1140, y: 335 },
    ],
    waves: [
      { groups: [{ enemyId: 'tar_blob', count: 6, interval: 1.15, delay: 0 }] },
      {
        groups: [
          { enemyId: 'tar_blob', count: 6, interval: 1.0, delay: 0 },
          { enemyId: 'ember_imp', count: 4, interval: 0.85, delay: 3.5 },
        ],
      },
      {
        groups: [
          { enemyId: 'pebble_swarm', count: 10, interval: 0.32, delay: 0 },
          { enemyId: 'tar_blob', count: 6, interval: 0.95, delay: 4.0 },
        ],
      },
      {
        groups: [
          { enemyId: 'ash_bat', count: 6, interval: 1.05, delay: 0 },
          { enemyId: 'tar_blob', count: 6, interval: 0.95, delay: 2.8 },
        ],
      },
      {
        groups: [
          { enemyId: 'rock_beetle', count: 4, interval: 1.8, delay: 0 },
          { enemyId: 'ember_imp', count: 8, interval: 0.65, delay: 3.0 },
        ],
      },
      {
        groups: [
          { enemyId: 'ash_bat', count: 8, interval: 0.9, delay: 0 },
          { enemyId: 'pebble_swarm', count: 15, interval: 0.25, delay: 2.5 },
          { enemyId: 'rock_beetle', count: 3, interval: 1.9, delay: 5.0 },
        ],
      },
      {
        groups: [
          { enemyId: 'rock_beetle', count: 6, interval: 1.5, delay: 0 },
          { enemyId: 'ember_imp', count: 10, interval: 0.55, delay: 2.0 },
          { enemyId: 'ash_bat', count: 7, interval: 0.9, delay: 4.5 },
        ],
      },
      {
        groups: [
          { enemyId: 'magma_golem', count: 1, interval: 1.0, delay: 0 },
          { enemyId: 'tar_blob', count: 8, interval: 1.0, delay: 2.0 },
          { enemyId: 'ash_bat', count: 6, interval: 1.1, delay: 5.0 },
        ],
      },
    ],
  },

  tar_pit_canyon: {
    id: 'tar_pit_canyon',
    name: 'Tar Pit Canyon',
    subtitle: '10 Waves • Twin Paths',
    theme: 'canyon',
    startingAmber: { sunny: 230, volcano: 185 },
    cavePositions: [
      { x: 106, y: 175 },
      { x: 106, y: 545 },
    ],
    nestPos: { x: 1158, y: 365 },
    paths: [
      // Upper Volcano Cave -> merges at (570, 365) -> Nest
      [
        { x: 106, y: 175 },
        { x: 270, y: 160 },
        { x: 430, y: 210 },
        { x: 570, y: 365 },
        { x: 755, y: 365 },
        { x: 910, y: 255 },
        { x: 1055, y: 325 },
        { x: 1158, y: 365 },
      ],
      // Lower Volcano Cave -> identical merge from (570, 365) -> Nest
      [
        { x: 106, y: 545 },
        { x: 270, y: 565 },
        { x: 430, y: 515 },
        { x: 570, y: 365 },
        { x: 755, y: 365 },
        { x: 910, y: 255 },
        { x: 1055, y: 325 },
        { x: 1158, y: 365 },
      ],
    ],
    pads: [
      { id: 'tp_1', x: 245, y: 255 },
      { id: 'tp_2', x: 245, y: 470 },
      { id: 'tp_3', x: 410, y: 315 },
      { id: 'tp_4', x: 410, y: 420 },
      { id: 'tp_5', x: 575, y: 265 },
      { id: 'tp_6', x: 575, y: 465 },
      { id: 'tp_7', x: 710, y: 275 },
      { id: 'tp_8', x: 710, y: 455 },
      { id: 'tp_9', x: 860, y: 390 },
      { id: 'tp_10', x: 925, y: 170 },
      { id: 'tp_11', x: 1030, y: 430 },
      { id: 'tp_12', x: 1080, y: 230 },
    ],
    waves: [
      {
        groups: [
          { enemyId: 'tar_blob', count: 5, interval: 1.1, delay: 0, pathIndex: 0 },
          { enemyId: 'tar_blob', count: 5, interval: 1.1, delay: 0.6, pathIndex: 1 },
        ],
      },
      {
        groups: [
          { enemyId: 'ember_imp', count: 6, interval: 0.8, delay: 0, pathIndex: 0 },
          { enemyId: 'tar_blob', count: 6, interval: 0.95, delay: 1.0, pathIndex: 1 },
        ],
      },
      {
        groups: [
          { enemyId: 'pebble_swarm', count: 10, interval: 0.28, delay: 0, pathIndex: 0 },
          { enemyId: 'pebble_swarm', count: 10, interval: 0.28, delay: 1.8, pathIndex: 1 },
        ],
      },
      {
        groups: [
          { enemyId: 'ash_bat', count: 5, interval: 1.0, delay: 0, pathIndex: 0 },
          { enemyId: 'ash_bat', count: 5, interval: 1.0, delay: 1.0, pathIndex: 1 },
        ],
      },
      {
        groups: [
          { enemyId: 'rock_beetle', count: 4, interval: 1.7, delay: 0, pathIndex: 0 },
          { enemyId: 'rock_beetle', count: 4, interval: 1.7, delay: 0.9, pathIndex: 1 },
        ],
      },
      {
        groups: [
          { enemyId: 'ember_imp', count: 10, interval: 0.55, delay: 0, pathIndex: 0 },
          { enemyId: 'ash_bat', count: 6, interval: 0.9, delay: 1.5, pathIndex: 1 },
          { enemyId: 'tar_blob', count: 8, interval: 0.85, delay: 3.0, pathIndex: 1 },
        ],
      },
      {
        groups: [
          { enemyId: 'pebble_swarm', count: 15, interval: 0.24, delay: 0, pathIndex: 0 },
          { enemyId: 'rock_beetle', count: 5, interval: 1.5, delay: 1.5, pathIndex: 1 },
        ],
      },
      {
        groups: [
          { enemyId: 'ash_bat', count: 9, interval: 0.8, delay: 0, pathIndex: 0 },
          { enemyId: 'ember_imp', count: 10, interval: 0.55, delay: 1.2, pathIndex: 1 },
          { enemyId: 'rock_beetle', count: 4, interval: 1.6, delay: 3.5, pathIndex: 0 },
        ],
      },
      {
        groups: [
          { enemyId: 'rock_beetle', count: 6, interval: 1.4, delay: 0, pathIndex: 0 },
          { enemyId: 'rock_beetle', count: 6, interval: 1.4, delay: 0.8, pathIndex: 1 },
          { enemyId: 'ash_bat', count: 8, interval: 0.85, delay: 3.0, pathIndex: 0 },
        ],
      },
      {
        groups: [
          { enemyId: 'magma_golem', count: 1, interval: 1.0, delay: 0, pathIndex: 0 },
          { enemyId: 'rock_beetle', count: 4, interval: 1.8, delay: 2.5, pathIndex: 1 },
          { enemyId: 'ash_bat', count: 8, interval: 0.95, delay: 4.0, pathIndex: 1 },
        ],
      },
    ],
  },

  volcano_peak: {
    id: 'volcano_peak',
    name: 'Volcano Peak',
    subtitle: '12 Waves • High Ground',
    theme: 'volcano',
    startingAmber: { sunny: 250, volcano: 200 },
    cavePositions: [{ x: 112, y: 175 }],
    nestPos: { x: 1152, y: 555 },
    paths: [
      [
        { x: 112, y: 175 },
        { x: 320, y: 165 },
        { x: 540, y: 190 },
        { x: 780, y: 195 },
        { x: 855, y: 345 },
        { x: 645, y: 465 },
        { x: 395, y: 380 },
        { x: 335, y: 550 },
        { x: 615, y: 605 },
        { x: 925, y: 575 },
        { x: 1152, y: 555 },
      ],
    ],
    pads: [
      { id: 'vp_high', x: 635, y: 335, highGround: true },
      { id: 'vp_2', x: 250, y: 265 },
      { id: 'vp_3', x: 435, y: 270 },
      { id: 'vp_4', x: 760, y: 295 },
      { id: 'vp_5', x: 950, y: 270 },
      { id: 'vp_6', x: 940, y: 455 },
      { id: 'vp_7', x: 755, y: 515 },
      { id: 'vp_8', x: 505, y: 510 },
      { id: 'vp_9', x: 235, y: 450 },
      { id: 'vp_10', x: 470, y: 120 },
      { id: 'vp_11', x: 1065, y: 465 },
    ],
    waves: [
      { groups: [{ enemyId: 'tar_blob', count: 8, interval: 1.0, delay: 0 }] },
      {
        groups: [
          { enemyId: 'ember_imp', count: 8, interval: 0.72, delay: 0 },
          { enemyId: 'tar_blob', count: 6, interval: 0.9, delay: 3.0 },
        ],
      },
      {
        groups: [
          { enemyId: 'pebble_swarm', count: 15, interval: 0.25, delay: 0 },
          { enemyId: 'ember_imp', count: 6, interval: 0.7, delay: 3.5 },
        ],
      },
      {
        groups: [
          { enemyId: 'ash_bat', count: 8, interval: 0.9, delay: 0 },
          { enemyId: 'tar_blob', count: 6, interval: 0.9, delay: 2.5 },
        ],
      },
      {
        groups: [
          { enemyId: 'rock_beetle', count: 6, interval: 1.5, delay: 0 },
          { enemyId: 'pebble_swarm', count: 15, interval: 0.24, delay: 3.0 },
        ],
      },
      {
        groups: [
          { enemyId: 'ash_bat', count: 10, interval: 0.8, delay: 0 },
          { enemyId: 'ember_imp', count: 10, interval: 0.55, delay: 2.0 },
        ],
      },
      {
        groups: [
          { enemyId: 'rock_beetle', count: 7, interval: 1.4, delay: 0 },
          { enemyId: 'ash_bat', count: 8, interval: 0.85, delay: 2.5 },
        ],
      },
      {
        groups: [
          { enemyId: 'pebble_swarm', count: 25, interval: 0.2, delay: 0 },
          { enemyId: 'ember_imp', count: 12, interval: 0.5, delay: 3.0 },
        ],
      },
      {
        groups: [
          { enemyId: 'rock_beetle', count: 8, interval: 1.3, delay: 0 },
          { enemyId: 'tar_blob', count: 10, interval: 0.75, delay: 2.0 },
          { enemyId: 'ash_bat', count: 9, interval: 0.8, delay: 4.0 },
        ],
      },
      {
        groups: [
          { enemyId: 'ash_bat', count: 14, interval: 0.65, delay: 0 },
          { enemyId: 'rock_beetle', count: 6, interval: 1.4, delay: 2.0 },
        ],
      },
      {
        groups: [
          { enemyId: 'rock_beetle', count: 10, interval: 1.2, delay: 0 },
          { enemyId: 'ember_imp', count: 16, interval: 0.45, delay: 2.0 },
          { enemyId: 'ash_bat', count: 10, interval: 0.75, delay: 4.0 },
        ],
      },
      {
        groups: [
          { enemyId: 'magma_golem', count: 1, interval: 1.0, delay: 0 },
          { enemyId: 'rock_beetle', count: 5, interval: 1.6, delay: 2.5 },
          { enemyId: 'ash_bat', count: 10, interval: 0.85, delay: 4.5 },
        ],
      },
    ],
  },
};
