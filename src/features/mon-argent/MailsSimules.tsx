"use client";
import { Mail } from "lucide-react";
import { Button, Card, Tag } from "@/components/ui";
import { useDemo, useMailsSimules } from "./api";

/** Mail de dépassement (ESF-187), montré au lieu d'être envoyé. Affiché en démonstration seulement. */
export function MailsSimules() {
  const mails = useMailsSimules();
  const demo = useDemo();
  if (!mails.data?.length) return null;
  return (
    <Card className="stack mail" role="status" aria-label="Mail et notification simulés">
      <Tag tone="gold" icon={Mail}>
        Mail et notification simulés : rien n&apos;a été envoyé
      </Tag>
      {mails.data.map(mail => (
        <div className="stack" key={mail.id}>
          <div>
            <small>À : {mail.destinataire}</small>
            <h2>{mail.objet}</h2>
          </div>
          <p>{mail.texte}</p>
        </div>
      ))}
      <div className="actions">
        <Button variant="secondary" disabled={demo.isPending} onClick={() => demo.mutate({ action: "FERMER_MAILS" })}>
          Fermer
        </Button>
      </div>
    </Card>
  );
}
