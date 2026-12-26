'use client';
import PlayerBrowser from './player-browser';
import type {PlayerBrowserOptions} from '../../lib/player-browser';
export default function Radar({initial}:{initial?:PlayerBrowserOptions}){return <PlayerBrowser mode="radar" initial={initial}/>;}
