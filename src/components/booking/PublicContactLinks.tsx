import { contact } from '@/lib/contact'
import { whatsappHref, emailHref, policyHref } from '@/lib/contactConfig'

/** Opening an external client is not evidence that any message was sent or delivered. */
export function PublicContactLinks() {
  const whatsapp = whatsappHref(contact.whatsapp, contact.whatsappMessage),
    email = emailHref(contact.email)
  const privacy = policyHref(contact.privacy)
  return (
    <aside className="public-contact" aria-label="Contato da barbearia">
      {whatsapp ? (
        <a href={whatsapp} target="_blank" rel="noopener noreferrer">
          Entre em contato pelo WhatsApp
        </a>
      ) : (
        <p>WhatsApp da barbearia não configurado.</p>
      )}
      {email && <a href={email}>Abrir aplicativo de e-mail</a>}
      {(whatsapp || email) && (
        <p>
          A conversa ou aplicativo será aberto. Você revisa e envia a mensagem;
          o site não confirma a entrega.
        </p>
      )}
      {privacy && (
        <a href={privacy} target="_blank" rel="noopener noreferrer">
          Política de privacidade
        </a>
      )}
    </aside>
  )
}
