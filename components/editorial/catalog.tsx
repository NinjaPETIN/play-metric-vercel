'use client';
import PlayerBrowser from './player-browser';
import type {PlayerBrowserOptions} from '../../lib/player-browser';
export default function ResearchCatalog({initial}:{initial?:PlayerBrowserOptions}){return <PlayerBrowser mode="catalog" initial={initial}/>;}
