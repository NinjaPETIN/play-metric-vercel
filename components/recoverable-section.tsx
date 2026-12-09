'use client';
import {Component,type ReactNode} from 'react';
import {CircleAlert} from 'lucide-react';
export default class RecoverableSection extends Component<{children:ReactNode;label:string},{failed:boolean;version:number}>{
 state={failed:false,version:0};
 static getDerivedStateFromError(){return {failed:true};}
 render(){return this.state.failed?<section className="section-recovery" data-ui-state="error" role="status"><CircleAlert size={22} aria-hidden="true"/><h3>{this.props.label} no está disponible</h3><p>Tu selección se conserva. Podés reintentar esta sección y seguir usando el resto del análisis.</p><button type="button" className="button" onClick={()=>this.setState(s=>({failed:false,version:s.version+1}))}>Reintentar sección</button></section>:<div className="recoverable-section" key={this.state.version}>{this.props.children}</div>;}
}
