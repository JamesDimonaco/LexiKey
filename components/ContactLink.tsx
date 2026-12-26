const EMAIL = "dimonaco.james@gmail.com";

/** Opens an email to us. Shows the address unless given other words. */
export function ContactLink({ children = EMAIL }: { children?: React.ReactNode }) {
  return (
    <a href={`mailto:${EMAIL}`} className="link break-words">
      {children}
    </a>
  );
}
