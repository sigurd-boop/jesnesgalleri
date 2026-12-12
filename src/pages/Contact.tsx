import { ButtonLink, Eyebrow, PageTitle, Surface } from '../components/Bits';

const contactPoints = [
  {
    label: 'Inquiries',
    value: 'contact@jesne.art',
    href: 'mailto:contact@jesne.art',
  },
  {
    label: 'Social',
    value: 'bksnappen',
    href: 'https://snapchat.com/add/bksnappen',
  },
];

const ContactPage = () => {
  return (
    <div className="mx-auto max-w-4xl space-y-16">
      <section className="space-y-6 text-center animate-fade-in-up">
        <Eyebrow>contact</Eyebrow>
        <PageTitle>Get in touch</PageTitle>
      </section>

      <section className="grid gap-6 sm:grid-cols-2 animate-fade-in-up">
        {contactPoints.map((item) => (
          <Surface key={item.label} className="space-y-2">
            <span className="text-xs uppercase tracking-[0.35em] text-slate-500">{item.label}</span>
            {item.href ? (
              <a
                href={item.href}
                className="block text-lg font-medium text-slate-900 transition-colors hover:text-slate-600"
              >
                {item.value}
              </a>
            ) : (
              <p className="text-lg font-medium text-slate-900">{item.value}</p>
            )}
          </Surface>
        ))}
      </section>

      <Surface variant="subtle" className="space-y-4 animate-fade-in-up">
        <h2 className="text-lg font-semibold text-slate-900">Inquiries</h2>
        <ButtonLink href="mailto:contact@jesne.art?subject=Inquiry" className="w-fit">
          Email me
        </ButtonLink>
      </Surface>
    </div>
  );
};

export default ContactPage;
