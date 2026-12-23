import type { ValleyId } from '../types';
import type { ValleyDef } from './types';

export const PACK_RUSH_VALLEY_ORDER: ValleyId[] = [
  'clover_valley',
  'twin_bridge_basin',
  'crater_fortress',
];

export const PACK_RUSH_VALLEYS: Record<ValleyId, ValleyDef> = {
  // 1. Clover Valley (Beginner — 8 Waves, 2 northern canyon passes)
  clover_valley: {
    id: 'clover_valley',
    name: 'Clover Valley',
    subtitle: '2 Northern Passes • 8 Waves',
    icon: '🍀',
    palette: 'clover',
    startingAmber: { sunny: 55, volcano: 45 },
    nestPos: { x: 700, y: 690 },
    rallyStonePos: { x: 700, y: 540 },
    obstacles: [
      { kind: 'circle', x: 700, y: 170, r: 74, visual: 'rock' },
      { kind: 'circle', x: 140, y: 310, r: 62, visual: 'rock' },
      { kind: 'circle', x: 1260, y: 310, r: 62, visual: 'rock' },
      { kind: 'circle', x: 200, y: 740, r: 58, visual: 'rock' },
      { kind: 'circle', x: 1200, y: 740, r: 58, visual: 'rock' },
    ],
    bridges: [],
    lanes: [
      {
        id: 0,
        entryPos: { x: 350, y: 50 },
        dangerArrowPos: { x: 350, y: 84 },
        waypoints: [
          { x: 360, y: 210 },
          { x: 430, y: 360 },
          { x: 540, y: 530 },
          { x: 700, y: 690 },
        ],
      },
      {
        id: 1,
        entryPos: { x: 1050, y: 50 },
        dangerArrowPos: { x: 1050, y: 84 },
        waypoints: [
          { x: 1040, y: 210 },
          { x: 970, y: 360 },
          { x: 860, y: 530 },
          { x: 700, y: 690 },
        ],
      },
    ],
    pads: [
      { id: 'cv_nest', kind: 'nest', x: 700, y: 690, unlockNestLevel: 1, laneIds: [0, 1] },
      // 2 Dino Caves
      { id: 'cv_cave_w', kind: 'cave', x: 485, y: 470, unlockNestLevel: 1, laneIds: [0], rallyPos: { x: 445, y: 390 } },
      { id: 'cv_cave_e', kind: 'cave', x: 915, y: 470, unlockNestLevel: 1, laneIds: [1], rallyPos: { x: 955, y: 390 } },
      // 2 Barricades
      { id: 'cv_bar_w', kind: 'barricade', x: 425, y: 335, unlockNestLevel: 1, laneIds: [0], angle: 0.35 },
      { id: 'cv_bar_e', kind: 'barricade', x: 975, y: 335, unlockNestLevel: 1, laneIds: [1], angle: -0.35 },
      // 6 Outposts (Towers + Berry Patches)
      { id: 'cv_ptero_w', kind: 'ptero_tower', x: 315, y: 410, unlockNestLevel: 1, laneIds: [0] },
      { id: 'cv_ptero_e', kind: 'ptero_tower', x: 1085, y: 410, unlockNestLevel: 1, laneIds: [1] },
      { id: 'cv_berry_w', kind: 'berry_patch', x: 525, y: 735, unlockNestLevel: 1, laneIds: [0] },
      { id: 'cv_berry_e', kind: 'berry_patch', x: 875, y: 735, unlockNestLevel: 2, laneIds: [1] },
      { id: 'cv_stego_c', kind: 'stego_slinger', x: 700, y: 395, unlockNestLevel: 2, laneIds: [0, 1] },
      { id: 'cv_stego_s', kind: 'stego_slinger', x: 700, y: 815, unlockNestLevel: 3, laneIds: [0, 1] },
    ],
    waves: [
      { groups: [{ invaderId: 'tar_blob', count: 10, interval: 0.75, delay: 0.2, laneId: 0 }] },
      {
        groups: [
          { invaderId: 'tar_blob', count: 10, interval: 0.65, delay: 0.2, laneId: 1 },
          { invaderId: 'ember_imp', count: 6, interval: 0.55, delay: 2.0, laneId: 1 },
        ],
      },
      {
        groups: [
          { invaderId: 'tar_blob', count: 10, interval: 0.6, delay: 0.2, laneId: 0 },
          { invaderId: 'ember_imp', count: 8, interval: 0.5, delay: 1.0, laneId: 1 },
        ],
      },
      {
        groups: [
          { invaderId: 'rock_beetle', count: 4, interval: 1.4, delay: 0.2, laneId: 0 },
          { invaderId: 'tar_blob', count: 12, interval: 0.55, delay: 1.2, laneId: 0 },
          { invaderId: 'ash_bat', count: 6, interval: 0.85, delay: 2.5, laneId: 1 },
        ],
      },
      {
        groups: [
          { invaderId: 'tar_blob', count: 14, interval: 0.48, delay: 0.2, laneId: 0 },
          { invaderId: 'rock_beetle', count: 5, interval: 1.3, delay: 1.0, laneId: 1 },
          { invaderId: 'ember_imp', count: 10, interval: 0.45, delay: 2.2, laneId: 1 },
        ],
      },
      {
        groups: [
          { invaderId: 'ash_bat', count: 9, interval: 0.7, delay: 0.2, laneId: 0 },
          { invaderId: 'rock_beetle', count: 6, interval: 1.2, delay: 0.6, laneId: 1 },
          { invaderId: 'tar_blob', count: 16, interval: 0.42, delay: 1.5, laneId: 0 },
        ],
      },
      {
        groups: [
          { invaderId: 'ember_imp', count: 14, interval: 0.36, delay: 0.2, laneId: 0 },
          { invaderId: 'ember_imp', count: 14, interval: 0.36, delay: 0.4, laneId: 1 },
          { invaderId: 'rock_beetle', count: 6, interval: 1.1, delay: 2.0, laneId: 0 },
          { invaderId: 'ash_bat', count: 8, interval: 0.65, delay: 3.0, laneId: 1 },
        ],
      },
      {
        groups: [
          { invaderId: 'magma_golem', count: 1, interval: 1.0, delay: 0.5, laneId: 0 },
          { invaderId: 'tar_blob', count: 16, interval: 0.4, delay: 1.2, laneId: 0 },
          { invaderId: 'rock_beetle', count: 6, interval: 1.1, delay: 1.8, laneId: 1 },
          { invaderId: 'ash_bat', count: 8, interval: 0.65, delay: 3.0, laneId: 1 },
        ],
      },
    ],
  },

  // 2. Twin-Bridge Basin (Intermediate — 10 Waves, sparkling river + 3 bridges)
  twin_bridge_basin: {
    id: 'twin_bridge_basin',
    name: 'Twin-Bridge Basin',
    subtitle: '3 River Bridges • 10 Waves',
    icon: '🌉',
    palette: 'basin',
    startingAmber: { sunny: 65, volcano: 55 },
    nestPos: { x: 700, y: 740 },
    rallyStonePos: { x: 700, y: 595 },
    obstacles: [
      // River banks split into 4 segments leaving 3 clean bridge openings at x=280, x=700, x=1120
      { kind: 'rect', x: 0, y: 370, w: 225, h: 64, visual: 'river' },
      { kind: 'rect', x: 335, y: 370, w: 310, h: 64, visual: 'river' },
      { kind: 'rect', x: 755, y: 370, w: 310, h: 64, visual: 'river' },
      { kind: 'rect', x: 1175, y: 370, w: 225, h: 64, visual: 'river' },
      { kind: 'circle', x: 115, y: 175, r: 52, visual: 'rock' },
      { kind: 'circle', x: 1285, y: 175, r: 52, visual: 'rock' },
    ],
    bridges: [
      { x: 225, y: 360, w: 110, h: 84 },
      { x: 645, y: 360, w: 110, h: 84 },
      { x: 1065, y: 360, w: 110, h: 84 },
    ],
    lanes: [
      {
        id: 0,
        entryPos: { x: 270, y: 48 },
        dangerArrowPos: { x: 270, y: 82 },
        waypoints: [
          { x: 280, y: 240 },
          { x: 280, y: 405 },
          { x: 430, y: 580 },
          { x: 700, y: 740 },
        ],
      },
      {
        id: 1,
        entryPos: { x: 700, y: 48 },
        dangerArrowPos: { x: 700, y: 82 },
        waypoints: [
          { x: 700, y: 240 },
          { x: 700, y: 405 },
          { x: 700, y: 560 },
          { x: 700, y: 740 },
        ],
      },
      {
        id: 2,
        entryPos: { x: 1130, y: 48 },
        dangerArrowPos: { x: 1130, y: 82 },
        waypoints: [
          { x: 1120, y: 240 },
          { x: 1120, y: 405 },
          { x: 970, y: 580 },
          { x: 700, y: 740 },
        ],
      },
    ],
    pads: [
      { id: 'tb_nest', kind: 'nest', x: 700, y: 740, unlockNestLevel: 1, laneIds: [0, 1, 2] },
      // 3 Caves
      { id: 'tb_cave_w', kind: 'cave', x: 350, y: 525, unlockNestLevel: 1, laneIds: [0], rallyPos: { x: 285, y: 465 } },
      { id: 'tb_cave_c', kind: 'cave', x: 700, y: 515, unlockNestLevel: 1, laneIds: [1], rallyPos: { x: 700, y: 460 } },
      { id: 'tb_cave_e', kind: 'cave', x: 1050, y: 525, unlockNestLevel: 2, laneIds: [2], rallyPos: { x: 1115, y: 465 } },
      // 3 Bridge Barricades
      { id: 'tb_bar_w', kind: 'barricade', x: 280, y: 410, unlockNestLevel: 1, laneIds: [0], angle: 0 },
      { id: 'tb_bar_c', kind: 'barricade', x: 700, y: 410, unlockNestLevel: 1, laneIds: [1], angle: 0 },
      { id: 'tb_bar_e', kind: 'barricade', x: 1120, y: 410, unlockNestLevel: 1, laneIds: [2], angle: 0 },
      // 8 Outposts
      { id: 'tb_ptero_w', kind: 'ptero_tower', x: 175, y: 490, unlockNestLevel: 1, laneIds: [0] },
      { id: 'tb_ptero_c', kind: 'ptero_tower', x: 560, y: 485, unlockNestLevel: 1, laneIds: [0, 1] },
      { id: 'tb_ptero_e', kind: 'ptero_tower', x: 1225, y: 490, unlockNestLevel: 1, laneIds: [2] },
      { id: 'tb_berry_w', kind: 'berry_patch', x: 470, y: 760, unlockNestLevel: 1, laneIds: [0] },
      { id: 'tb_berry_e', kind: 'berry_patch', x: 930, y: 760, unlockNestLevel: 2, laneIds: [2] },
      { id: 'tb_stego_w', kind: 'stego_slinger', x: 495, y: 610, unlockNestLevel: 2, laneIds: [0, 1] },
      { id: 'tb_stego_e', kind: 'stego_slinger', x: 840, y: 485, unlockNestLevel: 2, laneIds: [1, 2] },
      { id: 'tb_stego_s', kind: 'stego_slinger', x: 905, y: 610, unlockNestLevel: 3, laneIds: [1, 2] },
    ],
    waves: [
      { groups: [{ invaderId: 'tar_blob', count: 12, interval: 0.65, delay: 0.2, laneId: 1 }] },
      {
        groups: [
          { invaderId: 'tar_blob', count: 10, interval: 0.6, delay: 0.2, laneId: 0 },
          { invaderId: 'ember_imp', count: 8, interval: 0.48, delay: 1.5, laneId: 2 },
        ],
      },
      {
        groups: [
          { invaderId: 'rock_beetle', count: 4, interval: 1.3, delay: 0.2, laneId: 1 },
          { invaderId: 'tar_blob', count: 14, interval: 0.5, delay: 0.8, laneId: 0 },
        ],
      },
      {
        groups: [
          { invaderId: 'ash_bat', count: 8, interval: 0.72, delay: 0.2, laneId: 2 },
          { invaderId: 'ember_imp', count: 12, interval: 0.42, delay: 0.8, laneId: 1 },
          { invaderId: 'tar_blob', count: 10, interval: 0.5, delay: 1.4, laneId: 0 },
        ],
      },
      {
        groups: [
          { invaderId: 'magma_golem', count: 1, interval: 1.0, delay: 0.4, laneId: 1 },
          { invaderId: 'tar_blob', count: 14, interval: 0.45, delay: 1.0, laneId: 0 },
          { invaderId: 'tar_blob', count: 14, interval: 0.45, delay: 1.0, laneId: 2 },
        ],
      },
      {
        groups: [
          { invaderId: 'rock_beetle', count: 5, interval: 1.1, delay: 0.2, laneId: 0 },
          { invaderId: 'rock_beetle', count: 5, interval: 1.1, delay: 0.6, laneId: 2 },
          { invaderId: 'ash_bat', count: 10, interval: 0.6, delay: 2.0, laneId: 1 },
        ],
      },
      {
        groups: [
          { invaderId: 'ember_imp', count: 16, interval: 0.34, delay: 0.2, laneId: 0 },
          { invaderId: 'ember_imp', count: 16, interval: 0.34, delay: 0.4, laneId: 1 },
          { invaderId: 'ember_imp', count: 16, interval: 0.34, delay: 0.6, laneId: 2 },
        ],
      },
      {
        groups: [
          { invaderId: 'rock_beetle', count: 7, interval: 1.0, delay: 0.2, laneId: 1 },
          { invaderId: 'ash_bat', count: 10, interval: 0.58, delay: 0.8, laneId: 0 },
          { invaderId: 'tar_blob', count: 18, interval: 0.38, delay: 1.2, laneId: 2 },
        ],
      },
      {
        groups: [
          { invaderId: 'rock_beetle', count: 6, interval: 1.0, delay: 0.2, laneId: 0 },
          { invaderId: 'rock_beetle', count: 6, interval: 1.0, delay: 0.4, laneId: 2 },
          { invaderId: 'ember_imp', count: 16, interval: 0.34, delay: 1.0, laneId: 1 },
          { invaderId: 'ash_bat', count: 10, interval: 0.55, delay: 2.2, laneId: 1 },
        ],
      },
      {
        groups: [
          { invaderId: 'magma_golem', count: 1, interval: 1.0, delay: 0.4, laneId: 0 },
          { invaderId: 'magma_golem', count: 1, interval: 1.0, delay: 1.8, laneId: 2 },
          { invaderId: 'tar_blob', count: 18, interval: 0.36, delay: 1.2, laneId: 1 },
          { invaderId: 'ash_bat', count: 10, interval: 0.55, delay: 2.4, laneId: 1 },
        ],
      },
    ],
  },

  // 3. Crater Fortress (Challenge — 12 Waves, 4 compass entrances, twin boss finale)
  crater_fortress: {
    id: 'crater_fortress',
    name: 'Crater Fortress',
    subtitle: '4-Compass Siege • 12 Waves',
    icon: '🌋',
    palette: 'crater',
    startingAmber: { sunny: 75, volcano: 65 },
    nestPos: { x: 700, y: 450 },
    rallyStonePos: { x: 700, y: 565 },
    obstacles: [
      { kind: 'circle', x: 465, y: 265, r: 52, visual: 'vent' },
      { kind: 'circle', x: 935, y: 265, r: 52, visual: 'vent' },
      { kind: 'circle', x: 465, y: 635, r: 52, visual: 'vent' },
      { kind: 'circle', x: 935, y: 635, r: 52, visual: 'vent' },
    ],
    bridges: [],
    lanes: [
      {
        id: 0, // North
        entryPos: { x: 700, y: 46 },
        dangerArrowPos: { x: 700, y: 80 },
        waypoints: [
          { x: 700, y: 230 },
          { x: 700, y: 450 },
        ],
      },
      {
        id: 1, // East
        entryPos: { x: 1352, y: 450 },
        dangerArrowPos: { x: 1310, y: 450 },
        waypoints: [
          { x: 1020, y: 450 },
          { x: 700, y: 450 },
        ],
      },
      {
        id: 2, // South
        entryPos: { x: 700, y: 854 },
        dangerArrowPos: { x: 700, y: 820 },
        waypoints: [
          { x: 700, y: 670 },
          { x: 700, y: 450 },
        ],
      },
      {
        id: 3, // West
        entryPos: { x: 48, y: 450 },
        dangerArrowPos: { x: 90, y: 450 },
        waypoints: [
          { x: 380, y: 450 },
          { x: 700, y: 450 },
        ],
      },
    ],
    pads: [
      { id: 'cf_nest', kind: 'nest', x: 700, y: 450, unlockNestLevel: 1, laneIds: [0, 1, 2, 3] },
      // 4 Caves
      { id: 'cf_cave_n', kind: 'cave', x: 630, y: 310, unlockNestLevel: 1, laneIds: [0], rallyPos: { x: 700, y: 270 } },
      { id: 'cf_cave_e', kind: 'cave', x: 870, y: 385, unlockNestLevel: 1, laneIds: [1], rallyPos: { x: 945, y: 450 } },
      { id: 'cf_cave_s', kind: 'cave', x: 770, y: 590, unlockNestLevel: 2, laneIds: [2], rallyPos: { x: 700, y: 630 } },
      { id: 'cf_cave_w', kind: 'cave', x: 530, y: 515, unlockNestLevel: 2, laneIds: [3], rallyPos: { x: 455, y: 450 } },
      // 4 Barricade Gates
      { id: 'cf_bar_n', kind: 'barricade', x: 700, y: 235, unlockNestLevel: 1, laneIds: [0], angle: 0 },
      { id: 'cf_bar_e', kind: 'barricade', x: 985, y: 450, unlockNestLevel: 1, laneIds: [1], angle: Math.PI / 2 },
      { id: 'cf_bar_s', kind: 'barricade', x: 700, y: 665, unlockNestLevel: 1, laneIds: [2], angle: 0 },
      { id: 'cf_bar_w', kind: 'barricade', x: 415, y: 450, unlockNestLevel: 1, laneIds: [3], angle: Math.PI / 2 },
      // 10 Outposts
      { id: 'cf_ptero_nw', kind: 'ptero_tower', x: 575, y: 205, unlockNestLevel: 1, laneIds: [0, 3] },
      { id: 'cf_ptero_ne', kind: 'ptero_tower', x: 825, y: 205, unlockNestLevel: 1, laneIds: [0, 1] },
      { id: 'cf_ptero_se', kind: 'ptero_tower', x: 825, y: 695, unlockNestLevel: 2, laneIds: [1, 2] },
      { id: 'cf_ptero_sw', kind: 'ptero_tower', x: 575, y: 695, unlockNestLevel: 2, laneIds: [2, 3] },
      { id: 'cf_berry_nw', kind: 'berry_patch', x: 555, y: 380, unlockNestLevel: 1, laneIds: [3] },
      { id: 'cf_berry_se', kind: 'berry_patch', x: 845, y: 520, unlockNestLevel: 2, laneIds: [1] },
      { id: 'cf_stego_n', kind: 'stego_slinger', x: 775, y: 310, unlockNestLevel: 2, laneIds: [0, 1] },
      { id: 'cf_stego_s', kind: 'stego_slinger', x: 625, y: 590, unlockNestLevel: 2, laneIds: [2, 3] },
      { id: 'cf_stego_e', kind: 'stego_slinger', x: 1080, y: 350, unlockNestLevel: 3, laneIds: [1] },
      { id: 'cf_stego_w', kind: 'stego_slinger', x: 320, y: 550, unlockNestLevel: 3, laneIds: [3] },
    ],
    waves: [
      { groups: [{ invaderId: 'tar_blob', count: 14, interval: 0.58, delay: 0.2, laneId: 0 }] },
      {
        groups: [
          { invaderId: 'tar_blob', count: 12, interval: 0.55, delay: 0.2, laneId: 1 },
          { invaderId: 'ember_imp', count: 8, interval: 0.45, delay: 1.0, laneId: 3 },
        ],
      },
      {
        groups: [
          { invaderId: 'rock_beetle', count: 5, interval: 1.2, delay: 0.2, laneId: 0 },
          { invaderId: 'tar_blob', count: 14, interval: 0.48, delay: 0.8, laneId: 2 },
        ],
      },
      {
        groups: [
          { invaderId: 'ash_bat', count: 9, interval: 0.65, delay: 0.2, laneId: 1 },
          { invaderId: 'ember_imp', count: 12, interval: 0.4, delay: 0.8, laneId: 0 },
          { invaderId: 'tar_blob', count: 12, interval: 0.45, delay: 1.2, laneId: 3 },
        ],
      },
      {
        groups: [
          { invaderId: 'rock_beetle', count: 6, interval: 1.05, delay: 0.2, laneId: 2 },
          { invaderId: 'ember_imp', count: 14, interval: 0.36, delay: 0.6, laneId: 1 },
          { invaderId: 'ash_bat', count: 8, interval: 0.6, delay: 1.6, laneId: 3 },
        ],
      },
      {
        groups: [
          { invaderId: 'magma_golem', count: 1, interval: 1.0, delay: 0.4, laneId: 0 },
          { invaderId: 'tar_blob', count: 16, interval: 0.4, delay: 0.8, laneId: 1 },
          { invaderId: 'tar_blob', count: 16, interval: 0.4, delay: 1.2, laneId: 3 },
        ],
      },
      {
        groups: [
          { invaderId: 'ember_imp', count: 16, interval: 0.32, delay: 0.2, laneId: 0 },
          { invaderId: 'ember_imp', count: 16, interval: 0.32, delay: 0.4, laneId: 2 },
          { invaderId: 'rock_beetle', count: 6, interval: 1.0, delay: 1.2, laneId: 1 },
          { invaderId: 'rock_beetle', count: 6, interval: 1.0, delay: 1.4, laneId: 3 },
        ],
      },
      {
        groups: [
          { invaderId: 'ash_bat', count: 12, interval: 0.52, delay: 0.2, laneId: 0 },
          { invaderId: 'ash_bat', count: 12, interval: 0.52, delay: 0.6, laneId: 2 },
          { invaderId: 'rock_beetle', count: 7, interval: 0.95, delay: 1.0, laneId: 3 },
        ],
      },
      {
        groups: [
          { invaderId: 'tar_blob', count: 16, interval: 0.36, delay: 0.2, laneId: 0 },
          { invaderId: 'tar_blob', count: 16, interval: 0.36, delay: 0.4, laneId: 1 },
          { invaderId: 'tar_blob', count: 16, interval: 0.36, delay: 0.6, laneId: 2 },
          { invaderId: 'tar_blob', count: 16, interval: 0.36, delay: 0.8, laneId: 3 },
        ],
      },
      {
        groups: [
          { invaderId: 'magma_golem', count: 1, interval: 1.0, delay: 0.4, laneId: 2 },
          { invaderId: 'rock_beetle', count: 6, interval: 0.95, delay: 0.8, laneId: 1 },
          { invaderId: 'rock_beetle', count: 6, interval: 0.95, delay: 1.0, laneId: 3 },
          { invaderId: 'ash_bat', count: 10, interval: 0.55, delay: 1.8, laneId: 0 },
        ],
      },
      {
        groups: [
          { invaderId: 'ember_imp', count: 18, interval: 0.3, delay: 0.2, laneId: 0 },
          { invaderId: 'ember_imp', count: 18, interval: 0.3, delay: 0.4, laneId: 1 },
          { invaderId: 'rock_beetle', count: 7, interval: 0.9, delay: 1.0, laneId: 2 },
          { invaderId: 'ash_bat', count: 12, interval: 0.5, delay: 1.4, laneId: 3 },
        ],
      },
      // Wave 12 Finale: Twin Magma Golems from North & South + 4-compass swarm!
      {
        groups: [
          { invaderId: 'magma_golem', count: 1, interval: 1.0, delay: 0.4, laneId: 0 },
          { invaderId: 'magma_golem', count: 1, interval: 1.0, delay: 1.2, laneId: 2 },
          { invaderId: 'rock_beetle', count: 6, interval: 0.95, delay: 1.0, laneId: 1 },
          { invaderId: 'rock_beetle', count: 6, interval: 0.95, delay: 1.0, laneId: 3 },
          { invaderId: 'ash_bat', count: 10, interval: 0.55, delay: 2.2, laneId: 0 },
          { invaderId: 'ember_imp', count: 14, interval: 0.35, delay: 2.6, laneId: 2 },
        ],
      },
    ],
  },
};
