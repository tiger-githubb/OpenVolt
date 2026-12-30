import { buttonVariants } from "@openvolt/ui/components/button";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

import { Example } from "./example";
import { howItWorksTexts } from "./how-it-works-texts";

const REPOSITORY_URL = "https://github.com/tiger-githubb/OpenVolt";

const { rules, example, kept, phone, never, project, maps } = howItWorksTexts;

/** Du texte et des liens : cette page fonctionne sans JavaScript. */
export function HowItWorksPage() {
  return (
    <main className="mx-auto flex max-w-xl flex-col items-start gap-8 px-4 pt-4 pb-10">
      <header className="flex flex-col items-start gap-3">
        <BackLink />
        <h1 className="text-2xl font-semibold tracking-tight">
          {howItWorksTexts.title}
        </h1>
        <p>{howItWorksTexts.introduction}</p>
      </header>

      <Section title={rules.title}>
        <BulletList items={rules.list} />
        <p>{rules.limit}</p>
      </Section>

      <Section title={example.title}>
        <p>{example.introduction}</p>
        <Example />
      </Section>

      <Section title={kept.title}>
        <p>{kept.introduction}</p>
        <BulletList items={kept.list} />
        <p>{kept.duration}</p>
        <p>{kept.openingRequest}</p>
        <p>{kept.visibility}</p>
        <p>{kept.location}</p>
      </Section>

      <Section title={phone.title}>
        <BulletList items={phone.list} />
        <p>{phone.erase}</p>
      </Section>

      <Section title={never.title}>
        <BulletList items={never.list} />
      </Section>

      <Section title={project.title}>
        <p>{project.independence}</p>
        <p>{project.company}</p>
        <p>
          {project.openSource}{" "}
          <TextLink href={REPOSITORY_URL}>{project.repositoryLink}</TextLink>
        </p>
      </Section>

      <Section title={maps.title}>
        <BulletList
          items={maps.sources.map((source) => (
            <>
              {source.content}{" "}
              <TextLink href={source.url}>{source.author}</TextLink>.{" "}
              {maps.licence}{" "}
              <TextLink href={source.licenceUrl}>{source.licence}</TextLink>.
            </>
          ))}
        />
        <p>{maps.changes}</p>
      </Section>

      <BackLink />
    </main>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex w-full flex-col gap-3">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

function BulletList({ items }: { items: ReactNode[] }) {
  return (
    <ul className="flex list-disc flex-col gap-2 pl-5">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}

function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="underline underline-offset-2">
      {children}
    </a>
  );
}

function BackLink() {
  return (
    <a href="/" className={buttonVariants({ variant: "secondary" })}>
      <ArrowLeft aria-hidden data-icon="inline-start" />
      {howItWorksTexts.back}
    </a>
  );
}
