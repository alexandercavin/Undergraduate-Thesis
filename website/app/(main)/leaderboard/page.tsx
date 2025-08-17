import { FeedWrapper } from "@/components/feed-wrapper";
import { StickyWrapper } from "@/components/sticky-wrapper";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { getCurrentUser, getTopUsers } from "@/database/queries";
import Image from "next/image";
import { redirect } from "next/navigation";

const LeaderboardPage = async () => {
  const [currentUser, topUsers] = await Promise.all([
    getCurrentUser(),
    getTopUsers(),
  ]);

  if (!currentUser) {
    redirect("/"); 
  }

  return (
    <div className="flex flex-row-reverse gap-[48px] px-6">
      <StickyWrapper>
        <div className="bg-white shadow-lg rounded-xl p-4 w-full">
          <h2 className="font-bold text-lg mb-2">Welcome back,</h2>
          <div className="flex items-center gap-4">
            <Avatar className="h-12 w-12">
              <AvatarImage src={currentUser.userImageSrc} />
            </Avatar>
            <div>
              <p className="font-semibold text-neutral-800">
                {currentUser.userName}
              </p>
              <p className="text-muted-foreground text-sm">
                {currentUser.points} XP
              </p>
            </div>
          </div>
        </div>
      </StickyWrapper>

      <FeedWrapper>
        <div className="w-full flex flex-col items-center">
          <Image
            src="/leaderboard.svg"
            alt="Leaderboard"
            height={90}
            width={90}
          />
          <h1 className="text-center font-bold text-neutral-800 text-2xl my-6">
            Leaderboard
          </h1>
          <p className="text-muted-foreground text-center text-lg mb-6">
            See where you stand among other users in the community!
          </p>
          <Separator className="mb-4 h-0.5 rounded-full" />
          {topUsers.map((user, index) => (
            <div
              key={user.userId}
              className="flex items-center w-full p-2 px-4 rounded-xl hover:bg-gray-200/50"
            >
              <p className="font-bold text-violet-700 mr-4">{index + 1}</p>
              <Avatar className="border bg-purple-500 h-12 w-12 ml-3 mr-6">
                <AvatarImage className="object-cover" src={user.userImageSrc} />
              </Avatar>
              <p className="font-bold text-neutral-800 flex-1">
                {user.userName}
              </p>
              <p className="text-muted-foreground">{user.points} XP</p>
            </div>
          ))}
        </div>
      </FeedWrapper>
    </div>
  );
};

export default LeaderboardPage;
