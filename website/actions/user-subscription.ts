"use server";

import { auth, currentUser } from "@clerk/nextjs/server";
import { getUserSubscription } from "@/database/queries";
import { db } from "@/database/drizzle";
import crypto from "crypto";
// import { userSubscription } from "@/database/schema";
import { userSubscription } from "@/database/schema";
import { eq } from "drizzle-orm";
import midtransClient from "midtrans-client";

const snap = new midtransClient.Snap({
  isProduction: false, // change to true in production
  serverKey: process.env.MIDTRANS_SERVER_KEY!,
  clientKey: process.env.MIDTRANS_CLIENT_KEY!, // optional
});

const returnUrl = "https://yourwebsite.com/shop"; // same as absoluteUrl("/shop")

export const createMidtransUrl = async () => {
  const { userId } = await auth();
  const user = await currentUser();

  if (!userId || !user) {
    throw new Error("Unauthorized");
  }

  const userSubscriptionCheck = await getUserSubscription();

  // Skip if subscription is active
  if (userSubscriptionCheck?.isActive) {
    return { data: returnUrl };
  }

  // Create Midtrans Snap Transaction
  const shortenedOrderId = `ORD-${crypto
  .createHash("md5")
  .update(`${userId}-${Date.now()}`)
  .digest("hex")
  .slice(0, 12)}`;
  const transactionParams = {
    transaction_details: {
      order_id: shortenedOrderId,
      gross_amount: 200000, // in IDR
    },
    customer_details: {
      first_name: user.firstName || "User",
      email: user.emailAddresses[0].emailAddress,
    },
    callbacks: {
      finish: returnUrl,
    },
    metadata: {
      userId,
    },
  };

  const snapResponse = await snap.createTransaction(transactionParams);

  console.log(snapResponse)
  // Save new subscription entry to DB
  await db
    .insert(userSubscription!)
    .values({
      userId,
      midtransOrderId: transactionParams.transaction_details.order_id,
      midtransTransactionStatus: "pending", // initial status
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    })
    .onConflictDoUpdate({
      target: userSubscription!.userId,
      set: {
        midtransOrderId: transactionParams.transaction_details.order_id,
        midtransTransactionStatus: "pending",
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });

  return { data: snapResponse.redirect_url };
};
