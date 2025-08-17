import { config } from "dotenv";
import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";

import * as schema from "../database/schema";

config({ path: ".env" });

const sql = neon(process.env.DATABASE_URL!);

const db = drizzle(sql, { schema });

const main = async () => {
  try {
    console.log("seeding shop items");
    await db.delete(schema.shopItems);
    await db.insert(schema.shopItems).values([
      {
        id: "bonus-book",
        name: "Bonus Book Pack",
        description: "Get a pack of exclusive bonus books.",
        image: "/bonus-book.svg",
        cost: 30,
      },
      {
        id: "avatar-hat",
        name: "Funny Avatar Hat",
        description: "Give your avatar a stylish new look.",
        image: "/hat.svg",
        cost: 15,
      },
      {
        id: "reading-boost",
        name: "Reading Boost",
        description: "Unlock a temporary reading speed boost!",
        image: "/boost.svg",
        cost: 25,
      },
    ]);

    console.log("seeding finished");
  } catch (error) {
    console.error(error);
    throw new Error("failed to seed the database");
  }
};

main();
