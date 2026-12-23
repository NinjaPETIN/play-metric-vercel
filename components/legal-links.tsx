import Link from 'next/link';
export default function LegalLinks(){return <nav className="legal-links" aria-label="Información y derechos"><Link href="/privacidad">Privacidad</Link><Link href="/terminos">Términos</Link><Link href="/ayuda">Contacto</Link><Link href="/ayuda?tipo=arrepentimiento">Botón de arrepentimiento</Link><Link href="/ayuda?tipo=baja">Botón de baja de servicio</Link></nav>;}
