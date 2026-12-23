/** Public business data only. Never infer a legal identity from an account or brand. */
export function legalProfile(){
 const name=process.env.LEGAL_HOLDER_NAME?.trim().slice(0,160)||null;
 const address=process.env.LEGAL_CONTACT_ADDRESS?.trim().slice(0,240)||null;
 const raw=process.env.LEGAL_CONTACT_EMAIL?.trim();
 const email=raw&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)?raw.slice(0,200):null;
 const taxId=process.env.LEGAL_TAX_ID?.trim().slice(0,24)||null;
 return {name,address,email,taxId,complete:!!(name&&address&&email)};
}
export const legalVersion='2026-12-22';
