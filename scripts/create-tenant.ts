/**
 * White-label onboarding: one command per new restaurant client.
 *
 *   npm run tenant:create -- --name "Spice Route" --slug spice-route \
 *     --domain spiceroute.ae --email owner@spiceroute.ae --password "S3cure!Pass" \
 *     --currency AED --timezone Asia/Dubai --locales en,ar --country 971 --branch "Dubai Marina"
 *
 * The owner then signs in at https://<domain>/admin and configures everything else in the UI.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

function arg(name: string, fallback?: string) {
  const i = process.argv.indexOf(`--${name}`);
  const v = i > -1 ? process.argv[i + 1] : undefined;
  if (v === undefined && fallback === undefined) {
    console.error(`Missing --${name}`);
    process.exit(1);
  }
  return (v ?? fallback)!;
}

async function main() {
  const name = arg("name");
  const slug = arg("slug").toLowerCase();
  const domains = arg("domain").split(",").map((d) => d.trim().toLowerCase()).filter(Boolean);
  const email = arg("email").toLowerCase();
  const password = arg("password");
  if (password.length < 10) throw new Error("Password must be at least 10 characters");
  const locales = arg("locales", "en,ar").split(",");

  const tenant = await db.tenant.create({
    data: {
      name,
      slug,
      currency: arg("currency", "QAR").toUpperCase(),
      timezone: arg("timezone", "Asia/Qatar"),
      locales,
      defaultLocale: locales[0],
      content: { heroTitle: { en: name }, tagline: { en: "Indian · Pakistani · Arabic" } },
      seo: { title: { en: name } },
      settings: { countryCode: arg("country", "974") },
      domains: { create: domains.map((host) => ({ host })) },
      branches: { create: { slug: "main", name: { en: arg("branch", "Main") }, hours: [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, open: "12:00", close: "23:30" })) } },
      users: { create: { email, name: "Owner", role: "OWNER", passwordHash: await bcrypt.hash(password, 12) } },
    },
  });
  console.log(`✓ Tenant "${tenant.name}" (${tenant.id}) created`);
  domains.forEach((d) => console.log(`  → https://${d}/admin`));
  if (process.env.PLATFORM_DOMAIN) console.log(`  → https://${slug}.${process.env.PLATFORM_DOMAIN}/admin`);
}

main()
  .catch((e) => {
    console.error(e.message);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
