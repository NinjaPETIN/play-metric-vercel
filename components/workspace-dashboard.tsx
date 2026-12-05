'use client';
import {useSearchParams} from 'next/navigation';
import type {ComponentProps} from 'react';
import {isHomeView} from '../lib/workspace-state';
import Dashboard from '../app/dashboard';

// Query-only links, cached routes and browser Back must use the visible URL,
// including when the server page is reused with its previous initial props.
export default function WorkspaceDashboard(props:ComponentProps<typeof Dashboard>){
 const query=useSearchParams(),requested=query.get('view');
 const view=isHomeView(requested)?requested:props.initialView??'explore';
 return <Dashboard {...props} key={(props.accountScope??'guest')+':'+view} initialView={view}/>;
}
