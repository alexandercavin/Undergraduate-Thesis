"use client";

import { useEffect, useState } from "react";
import { FeedWrapper } from "@/components/feed-wrapper";
import { StickyWrapper } from "@/components/sticky-wrapper";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import Image from "next/image";

type User = {
  userName: string;
  userImageSrc: string;
  points: number;
};

type PageChunk = {
  id: string;
  start: number;
  end: number;
  reward: number;
  bookId: string;
};

export default function QuestsPage() {
  const [user, setUser] = useState<User | null>(null);
  const [questDescription, setQuestDescription] = useState("");
  const [chunks, setChunks] = useState<PageChunk[]>([]);
  const [claimed, setClaimed] = useState<string[]>([]); // claimed quest IDs
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [userRes, questRes, claimedRes] = await Promise.all([
          fetch("/api/sync-user"),
          fetch("/api/dynamic-quest"),
          fetch("/api/claim-reward"),
        ]);

        if (!userRes.ok || !questRes.ok || !claimedRes.ok) {
          throw new Error("Failed to fetch data");
        }

        const userData = await userRes.json();
        const questData = await questRes.json();
        const claimedData = await claimedRes.json();
        if (questData.needsNewBook) {
          // Redirect to scan page or show a prompt
          window.location.href = "/scan"; // or set a modal like before
          return;
        }
        setUser(userData);
        setQuestDescription(questData.questDescription);
        setChunks(questData.pageChunks);
        setClaimed(claimedData.chunkIds);
      } catch (error) {
        console.error(error);
      }
    };

    fetchData();
  }, []);

  const handleClaim = async (chunk: PageChunk) => {
    if (claimed.includes(chunk.id)) return;

    const res = await fetch("/api/claim-reward", {
      method: "POST",
      body: JSON.stringify({ chunkId: chunk.id, reward: chunk.reward, bookId: chunk.bookId }),
    });

    if (res.status === 409) {
      alert("You've already claimed this reward!");
      return;
    }

    if (!res.ok) {
      alert("Something went wrong.");
      return;
    }

    const updatedClaimed = [...claimed, chunk.id];
    setClaimed(updatedClaimed);
    setUser((prev) =>
      prev ? { ...prev, points: prev.points + chunk.reward } : prev
    );

    // Check if all chunks for this book are now claimed
    const bookChunks = chunks.filter((c) => c.bookId === chunk.bookId);
    const allClaimed = bookChunks.every((c) => updatedClaimed.includes(c.id));

    if (allClaimed) {
      await fetch("/api/mark-book-completed", {
        method: "POST",
        body: JSON.stringify({ bookId: chunk.bookId }),
      });

      setShowCompletionModal(true);
    }
  };

  if (!user) {
    return (
      <div className="flex justify-center items-center h-full">
        <p className="text-muted-foreground">Loading quests...</p>
      </div>
    );
  }

  const isChunkClaimable = (chunk: PageChunk) => {
    // Sort chunks by start page
    const sortedChunks = [...chunks].sort((a, b) => a.start - b.start);

    // Find first unclaimed chunk
    const firstUnclaimed = sortedChunks.find((c) => !claimed.includes(c.id));

    // Allow claim only if it's the first unclaimed one
    return firstUnclaimed?.id === chunk.id;
  };

  return (
    <div className="flex flex-row-reverse gap-[48px] px-6">
      <StickyWrapper>
        <div className="bg-white shadow-lg rounded-xl p-4 w-full">
          <h2 className="font-bold text-lg mb-2">Welcome back,</h2>
          <div className="flex items-center gap-4">
            <Avatar className="h-12 w-12">
              <AvatarImage src={user.userImageSrc} />
            </Avatar>
            <div>
              <p className="font-semibold text-neutral-800">{user.userName}</p>
              <p className="text-muted-foreground text-sm">{user.points} XP</p>
            </div>
          </div>
        </div>
      </StickyWrapper>

      <FeedWrapper>
        <div className="w-full flex flex-col items-center">
          <Image src="/quests.svg" alt="Quests" height={90} width={90} />
          <h1 className="text-center font-bold text-neutral-800 text-2xl my-6">
            Quests
          </h1>
          <p className="text-muted-foreground text-center text-lg mb-6">
            {questDescription || "Complete quests to earn rewards."}
          </p>
          <Separator className="mb-4 h-0.5 rounded-full" />
          <ul className="w-full">
            {chunks.map((chunk) => {
              const isClaimed = claimed.includes(chunk.id);

              return (
                <li
                  key={chunk.id}
                  className="flex items-center justify-between w-full p-4 gap-x-4 border-t-2"
                >
                  <Image
                    src="/points.svg"
                    alt="points"
                    width={60}
                    height={60}
                  />
                  <div className="flex flex-col gap-y-1 w-full">
                    <p className="text-neutral-700 text-xl font-bold">
                      Read pages {chunk.start}–{chunk.end}
                    </p>
                    <p className="text-muted-foreground text-sm">
                      Reward: {chunk.reward} XP
                    </p>
                  </div>
                  <Button
                    variant={isClaimed ? "locked" : "secondary"}
                    className="ml-4 whitespace-nowrap"
                    onClick={() => handleClaim(chunk)}
                    disabled={isClaimed || !isChunkClaimable(chunk)}
                  >
                    {isClaimed
                      ? "Claimed"
                      : !isChunkClaimable(chunk)
                      ? "Locked"
                      : "Claim"}
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>
      </FeedWrapper>
      <Dialog open={showCompletionModal} onOpenChange={setShowCompletionModal}>
        <DialogContent className="text-center">
          <DialogTitle>🎉 Book Completed!</DialogTitle>
          <p className="mt-2 mb-4">
            You've finished this book. Would you like to start a new one?
          </p>
          <div className="flex justify-center gap-4">
            <Button
              variant="outline"
              onClick={() => setShowCompletionModal(false)}
            >
              Not Now
            </Button>
            <Button
              onClick={() => {
                setShowCompletionModal(false);
                window.location.href = "/scan";
              }}
            >
              Yes, I Want to Upload a New Book Cover And Get New Recommendations!
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
