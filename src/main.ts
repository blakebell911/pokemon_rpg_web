import Phaser from 'phaser';
import { SCREEN_WIDTH, SCREEN_HEIGHT, FPS } from './settings';
import { loadTypeChart } from './battle/TypeChart';
import { TitleScene } from './scenes/TitleScene';
import { StarterScene } from './scenes/StarterScene';
import { OverworldScene } from './scenes/OverworldScene';
import { BattleScene } from './scenes/BattleScene';
import { PokemonSpeciesData } from './models/PokemonSpecies';
import { MoveSpec } from './models/Move';

async function loadGameData() {
  const [speciesRaw, movesRaw, typeChartRaw, wildEncounters, trainers] = await Promise.all([
    fetch('./data/pokemon/species.json').then(r => r.json()),
    fetch('./data/pokemon/moves.json').then(r => r.json()),
    fetch('./data/type_chart.json').then(r => r.json()),
    fetch('./data/wild_encounters.json').then(r => r.json()),
    fetch('./data/trainers.json').then(r => r.json()),
  ]);

  loadTypeChart(typeChartRaw);

  return {
    speciesData:    speciesRaw   as Record<string, PokemonSpeciesData>,
    moveSpecs:      movesRaw     as Record<string, MoveSpec>,
    wildEncounters: wildEncounters,
    trainers:       trainers,
  };
}

async function main() {
  const gameData = await loadGameData();

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    width:  SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    fps:    { target: FPS },
    backgroundColor: '#0a0a1a',
    scene: [TitleScene, StarterScene, OverworldScene, BattleScene],
    scale: {
      mode:       Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
  };

  const game = new Phaser.Game(config);

  game.registry.set('speciesData',    gameData.speciesData);
  game.registry.set('moveSpecs',      gameData.moveSpecs);
  game.registry.set('wildEncounters', gameData.wildEncounters);
  game.registry.set('trainers',       gameData.trainers);
  game.registry.set('playerTrainer',  null);
}

main().catch(console.error);
