import { Pokemon } from '../models/Pokemon';
import { Trainer, TeraOrb } from '../models/Trainer';
import { executeMove } from './MoveExecutor';
import { tickStatus, checkSleepWake, checkFreezeThaw, checkParalysisSkip } from './StatusEffects';
import { applyTera } from './TeraSystem';
import { chooseAction } from './AIController';

export enum BattleMode { Wild, Trainer }
export enum BattleResult { Ongoing, PlayerWin, PlayerLose, Fled }

export interface BattleContext {
  mode: BattleMode;
  playerParty: Pokemon[];
  enemyParty: Pokemon[];
  playerTrainer: Trainer;
  enemyTrainer: Trainer | null;
  activePlayerIdx: number;
  activeEnemyIdx: number;
  playerTeraUsed: boolean;
  enemyTeraUsed: boolean;
  turnNumber: number;
  result: BattleResult;
  log: string[];
}

export function makeBattleContext(
  mode: BattleMode,
  playerParty: Pokemon[],
  enemyParty: Pokemon[],
  playerTrainer: Trainer,
  enemyTrainer: Trainer | null = null,
): BattleContext {
  return {
    mode, playerParty, enemyParty, playerTrainer, enemyTrainer,
    activePlayerIdx: 0, activeEnemyIdx: 0,
    playerTeraUsed: false, enemyTeraUsed: false,
    turnNumber: 0, result: BattleResult.Ongoing, log: [],
  };
}

export function getActivePlayer(ctx: BattleContext): Pokemon { return ctx.playerParty[ctx.activePlayerIdx]; }
export function getActiveEnemy (ctx: BattleContext): Pokemon { return ctx.enemyParty[ctx.activeEnemyIdx]; }

export function battleStart(ctx: BattleContext): string[] {
  if (ctx.mode === BattleMode.Wild) {
    return [`A wild ${getActiveEnemy(ctx).name} appeared!`];
  }
  const name = ctx.enemyTrainer?.name ?? 'Trainer';
  return [`${name} wants to battle!`, `Go! ${getActiveEnemy(ctx).name}!`];
}

export function playerMove(ctx: BattleContext, moveIndex: number, useTera: boolean): string[] {
  const logs: string[] = [];
  const player = getActivePlayer(ctx);
  const enemy  = getActiveEnemy(ctx);

  // Player Tera
  if (useTera && !ctx.playerTeraUsed) {
    applyTera(player, ctx.playerTrainer.teraOrb, () => { ctx.playerTeraUsed = true; });
    logs.push(`${player.name} is Terastallizing into the ${player.teraType} type!`);
  }

  // Enemy AI
  const dummyOrb = new TeraOrb(false);
  const enemyOrb = ctx.enemyTrainer?.teraOrb ?? dummyOrb;
  const enemyAction = chooseAction(enemy, player, enemyOrb, ctx.enemyTeraUsed);

  if (enemyAction.type === 'tera_move' && !ctx.enemyTeraUsed) {
    applyTera(enemy, enemyOrb, () => { ctx.enemyTeraUsed = true; });
    logs.push(`The opposing ${enemy.name} is Terastallizing into the ${enemy.teraType} type!`);
  }

  const playerMoveInst = player.moves[moveIndex];
  const enemyMoveInst  = enemy.moves[enemyAction.moveIndex];

  // Flinch check
  let playerFlinched = false;
  if (player.volatileStatuses.includes('flinch')) {
    player.volatileStatuses = player.volatileStatuses.filter(s => s !== 'flinch');
    logs.push(`${player.name} flinched and couldn't move!`);
    playerFlinched = true;
  } else if (enemy.volatileStatuses.includes('flinch')) {
    enemy.volatileStatuses = enemy.volatileStatuses.filter(s => s !== 'flinch');
  }

  // Turn order
  const pPrio = playerMoveInst.spec.priority;
  const ePrio = enemyMoveInst.spec.priority;
  const pSpd  = player.effectiveStat('speed');
  const eSpd  = enemy.effectiveStat('speed');
  const playerGoesFirst = playerFlinched ? false
    : (pPrio !== ePrio ? pPrio > ePrio : pSpd >= eSpd);

  const first  = playerGoesFirst ? [player, playerMoveInst, enemy]  : [enemy, enemyMoveInst, player]  as const;
  const second = playerGoesFirst ? [enemy, enemyMoveInst, player]   : [player, playerMoveInst, enemy] as const;

  // First mover
  if (!first[0].isFainted) {
    const [skip, msg] = checkStatusSkip(first[0]);
    if (msg) logs.push(msg);
    if (!skip) logs.push(...executeMove(first[0], first[2], first[1]));
  }
  if (first[2].isFainted) {
    logs.push(...handleFaint(ctx, first[2]));
    logs.push(...endOfTurn(ctx));
    ctx.turnNumber++;
    return logs;
  }

  // Second mover
  if (!second[0].isFainted) {
    const [skip, msg] = checkStatusSkip(second[0]);
    if (msg) logs.push(msg);
    if (!skip) logs.push(...executeMove(second[0], second[2], second[1]));
  }
  if (second[2].isFainted) {
    logs.push(...handleFaint(ctx, second[2]));
  }

  logs.push(...endOfTurn(ctx));
  ctx.turnNumber++;
  return logs;
}

export function playerSwitch(ctx: BattleContext, partyIndex: number): string[] {
  const old = getActivePlayer(ctx);
  const next = ctx.playerParty[partyIndex];
  if (!next || next.isFainted || partyIndex === ctx.activePlayerIdx) return [];
  old.resetBattleState();
  ctx.activePlayerIdx = partyIndex;
  const logs = [`Come back, ${old.name}!`, `Go! ${next.name}!`];
  logs.push(...enemyAttacks(ctx));
  return logs;
}

export function playerFlee(ctx: BattleContext): string[] {
  if (ctx.mode === BattleMode.Wild) {
    ctx.result = BattleResult.Fled;
    return ['Got away safely!'];
  }
  return ["Can't flee from a trainer battle!"];
}

export function needsSwitch(ctx: BattleContext): boolean {
  return getActivePlayer(ctx).isFainted
    && ctx.playerParty.some(p => !p.isFainted);
}

function enemyAttacks(ctx: BattleContext): string[] {
  const enemy  = getActiveEnemy(ctx);
  const player = getActivePlayer(ctx);
  const usable = enemy.moves.filter(m => m.isUsable);
  if (!usable.length) return [`${enemy.name} has no moves!`];
  const move = usable[Math.floor(Math.random() * usable.length)];
  const logs = executeMove(enemy, player, move);
  if (player.isFainted) logs.push(...handleFaint(ctx, player));
  return logs;
}

function handleFaint(ctx: BattleContext, pokemon: Pokemon): string[] {
  const logs = [`${pokemon.name} fainted!`];
  const isPlayer = ctx.playerParty.includes(pokemon);

  if (isPlayer) {
    if (!ctx.playerParty.some(p => !p.isFainted)) {
      ctx.result = BattleResult.PlayerLose;
      logs.push('You have no more Pokémon...');
    }
  } else {
    if (!ctx.enemyParty.some(p => !p.isFainted)) {
      ctx.result = BattleResult.PlayerWin;
      logs.push(`You defeated ${ctx.enemyTrainer?.name ?? 'the wild Pokémon'}!`);
    } else {
      for (let i = 0; i < ctx.enemyParty.length; i++) {
        if (!ctx.enemyParty[i].isFainted) {
          ctx.activeEnemyIdx = i;
          logs.push(`Go! ${ctx.enemyParty[i].name}!`);
          break;
        }
      }
    }
  }
  return logs;
}

function endOfTurn(ctx: BattleContext): string[] {
  const logs: string[] = [];
  for (const mon of [getActivePlayer(ctx), getActiveEnemy(ctx)]) {
    if (!mon.isFainted) {
      logs.push(...tickStatus(mon));
      if (mon.isFainted) logs.push(...handleFaint(ctx, mon));
    }
  }
  return logs;
}

function checkStatusSkip(pokemon: Pokemon): [boolean, string | null] {
  const [slp, mSlp] = checkSleepWake(pokemon);
  if (slp) return [true, mSlp];
  const [frz, mFrz] = checkFreezeThaw(pokemon);
  if (frz) return [true, mFrz];
  const [par, mPar] = checkParalysisSkip(pokemon);
  if (par) return [true, mPar];
  return [false, null];
}
