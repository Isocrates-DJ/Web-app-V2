// Run with: node scripts/set-builder.js
const { PrismaClient } = require("@prisma/client");

const EMAIL = "jp.professional22@gmail.com";

async function main() {
  const prisma = new PrismaClient();
  try {
    const user = await prisma.user.update({
      where: { email: EMAIL },
      data: { isPro: true, isBuilder: true },
      select: { id: true, email: true, isPro: true, isBuilder: true },
    });
    console.log("Done:", user);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
