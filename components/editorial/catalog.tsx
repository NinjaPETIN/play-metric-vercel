'use client';
import PlayerBrowser from './player-browser';
import type {PlayerBrowserOptions} from '../../lib/player-browser';
export default function ResearchCatalog({initial,initialDirectory}:{initial?:PlayerBrowserOptions;initialDirectory?:string}){return <PlayerBrowser mode="catalog" initial={initial} initialDirectory={initialDirectory}/>;}
