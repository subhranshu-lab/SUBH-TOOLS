const PLACEHOLDER_CONTACT_EMAIL = "contact@example.com";

export function getContactEmail(): string {
  return (
    process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || PLACEHOLDER_CONTACT_EMAIL
  );
}

export function isContactEmailConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim());
}
