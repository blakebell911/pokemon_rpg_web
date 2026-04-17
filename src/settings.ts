export const SCREEN_WIDTH  = 1280;
export const SCREEN_HEIGHT = 720;
export const FPS           = 60;
export const TILE_SIZE     = 32;

export const TYPE_COLORS: Record<string, number> = {
  Normal:   0xa8a878,
  Fire:     0xf08030,
  Water:    0x6890f0,
  Electric: 0xf8d030,
  Grass:    0x78c850,
  Ice:      0x98d8d8,
  Fighting: 0xc03028,
  Poison:   0xa040a0,
  Ground:   0xe0c048,
  Flying:   0xa890f0,
  Psychic:  0xf85888,
  Bug:      0xa8b820,
  Rock:     0xb8a038,
  Ghost:    0x705898,
  Dragon:   0x7038f8,
  Dark:     0x705848,
  Steel:    0xb8b8d0,
  Fairy:    0xee99ac,
};

export const TYPE_COLORS_CSS: Record<string, string> = {
  Normal:   '#a8a878',
  Fire:     '#f08030',
  Water:    '#6890f0',
  Electric: '#f8d030',
  Grass:    '#78c850',
  Ice:      '#98d8d8',
  Fighting: '#c03028',
  Poison:   '#a040a0',
  Ground:   '#e0c048',
  Flying:   '#a890f0',
  Psychic:  '#f85888',
  Bug:      '#a8b820',
  Rock:     '#b8a038',
  Ghost:    '#705898',
  Dragon:   '#7038f8',
  Dark:     '#705848',
  Steel:    '#b8b8d0',
  Fairy:    '#ee99ac',
};

// Battle positions
export const ENEMY_CENTER  = { x: 880, y: 220 };
export const PLAYER_CENTER = { x: 320, y: 370 };

export const ENEMY_HUD  = { x: 50,  y: 30,  w: 380, h: 90 };
export const PLAYER_HUD = { x: 850, y: 400, w: 380, h: 90 };
export const MOVE_MENU  = { x: 0,   y: 540, w: 640, h: 180 };
export const DIALOGUE   = { x: 0,   y: 540, w: 1280, h: 180 };
