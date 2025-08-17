// app/api/sync-user/route.ts
import { auth, currentUser } from "@clerk/nextjs/server";
import { db } from "@/database/drizzle"; 
import { users } from "@/database/schema"; 
import { eq } from "drizzle-orm";

export async function POST() {
  const { userId } = await auth();
  const user = await currentUser();


  // Check if user already exists
  const existingUser = await db.query.users.findFirst({
    where: eq(users.userId, userId),
  });

  if (existingUser) {
    return new Response("User already exists", { status: 200 });
  }

  const newUser = {
    userId: userId,
    userName: user?.firstName,
    userImageSrc: user?.imageUrl,
    points: 0,
  };

  await db.insert(users).values(newUser);

  return new Response("User created", { status: 201 });
}

export async function GET() {
  const { userId } = await auth();

  if (!userId) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
    });
  }

  const user = await db.query.users.findFirst({
    where: eq(users.userId, userId),
  });

  if (!user) {
    return new Response(JSON.stringify({ error: "User not found" }), {
      status: 404,
    });
  }

  return new Response(JSON.stringify(user), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
    },
  });
}