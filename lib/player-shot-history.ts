import type { Game } from './analytics';
import { readEspn } from './espn-nba-read';
import { normalizeLiveScores } from './live-scores';
import { normalizeLiveBoxscore } from './live-boxscore';
import { identityName } from './player-identity';
import { cachedNbaRead } from './read-cache';

async function readShots(game: Game, name: string) {
 const day = game.date.replaceAll('-', '');
 const date = Date.parse(game.date + 'T12:00:00Z');
 const games = await cachedNbaRead('historical-espn-scoreboard:' + day, async () => ({ games:
  normalizeLiveScores(await readEspn('scoreboard?dates=' + day), date) }));
 const matches = games.games.filter(match => match.state === 'final'
  && new Date(match.startsAt).toLocaleDateString('en-CA', { timeZone: 'America/New_York' }) === game.date
  && (game.home ? match.home : match.away) === game.team
  && (game.home ? match.away : match.home) === game.opponent);
 if (matches.length !== 1) return {shots:[],available:false};
 const match = matches[0];
 const box = await cachedNbaRead('historical-espn-box:' + match.id, async () =>
  normalizeLiveBoxscore(await readEspn('summary?event=' + match.id), match, date));
 const candidates = box.teams.find(team => team.code === game.team)?.players.filter(player =>
  !player.didNotPlay && identityName(player.name) === identityName(name) && player.points === game.points);
 if (candidates?.length !== 1) return {shots:[],available:false};
 const shots=(box.context?.plays ?? []).flatMap(play =>
  play.athleteId === candidates[0].id && play.team === game.team && play.shot && play.shot.value !== 1 && play.shotLocation
   ? [{ id: match.id + ':' + play.id, gameId:game.gameId??game.date, date: game.date, opponent: game.opponent, made: play.shot.made, value: play.shot.value, ...play.shotLocation }]
   : []);
 return {shots,available:true};
}

export async function recentPlayerShots(games:Game[],name:string,reader=readShots){
 const selected=games.filter(g=>g.played&&g.minutes>0&&g.team&&g.gameId),results:Awaited<ReturnType<typeof readShots>>[]=[];let cursor=0,errors=0;
 await Promise.all(Array.from({length:Math.min(4,selected.length)},async()=>{while(cursor<selected.length){const game=selected[cursor++];try{results.push(await reader(game,name));}catch{errors++;}}}));
 if(selected.length&&errors===selected.length)throw Error('No se pudieron leer las jugadas.');
 const shots=results.flatMap(r=>r.shots);return {shots,games:new Set(shots.map(s=>s.gameId)).size,checked:games.length,covered:results.filter(r=>r.available).length,errors};
}
export type RecentPlayerShots=Awaited<ReturnType<typeof recentPlayerShots>>;
