import Link from 'next/link';
import {AuthLogo} from '../app/auth-ui';
import {ThemeToggle} from './workspace-theme';
import LegalLinks from './legal-links';
import PrivacyControls from './privacy-controls';
export default function LegalShell({title,description,children}:{title:string;description:string;children:React.ReactNode}){return <main className="legal-page"><header className="legal-top"><AuthLogo/><div><ThemeToggle/><Link className="button subtle" href="/">Volver a Statlane</Link></div></header><div className="legal-heading"><span>STATLANE · INFORMACIÓN Y DERECHOS</span><h1>{title}</h1><p>{description}</p></div><article className="legal-content">{children}</article><footer className="legal-footer"><LegalLinks/><PrivacyControls/></footer></main>;}
