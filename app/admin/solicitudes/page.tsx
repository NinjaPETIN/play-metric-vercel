import {notFound} from 'next/navigation';
import {requireChatGPTUser} from '../../chatgpt-auth';
import {isAccountAdmin} from '../../../lib/account-plan';
import {readSupportRequests} from '../../../lib/support-requests';
import LegalShell from '../../../components/legal-shell';
import SupportInbox from '../../../components/support-inbox';
import {legalProfile} from '../../../lib/legal-profile';
export const dynamic='force-dynamic';
export const metadata={title:'Solicitudes de usuarios · Administración',robots:{index:false,follow:false}};
export default async function Requests(){const user=await requireChatGPTUser('/admin/solicitudes');if(!isAccountAdmin(user.userId))notFound();const profile=legalProfile(),rows=await readSupportRequests();return <LegalShell title="Solicitudes de usuarios" description="Bandeja privada. Hasta 100 solicitudes vigentes, priorizando las pendientes.">{!profile.complete&&<aside className="legal-readiness"><strong>Identificación legal pendiente</strong><p>Falta definir el nombre o razón social del responsable, el domicilio de contacto y un correo real. No se han inventado ni publicado datos de identidad. Configurá LEGAL_HOLDER_NAME, LEGAL_CONTACT_ADDRESS y LEGAL_CONTACT_EMAIL; agregá LEGAL_TAX_ID cuando corresponda. Revisá también las condiciones de los proveedores y las transferencias internacionales antes de cerrar la revisión legal.</p></aside>}<p>La recepción no ejecuta bajas, eliminaciones ni devoluciones. Revisá y respondé cada pedido, verificá identidad cuando sea necesario y conservá constancia de la gestión. «Gestionada» solo cambia el estado de esta bandeja.</p><SupportInbox initial={rows}/></LegalShell>;}
