import { FeedWrapper } from "@/components/feed-wrapper";
import { getShopItems } from "@/database/queries";
import Image from "next/image";
import { Items } from "./items";
import { getCurrentUser } from "@/database/queries";
import { StickyWrapper } from "@/components/sticky-wrapper";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { redirect } from "next/navigation";
const ShopPage = async () => {
  const shopItems = await getShopItems();
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect("/");
  }
  return (
  <div className="flex flex-row-reverse gap-[48px] px-6">
    {/* Sticky User Info */}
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

    {/* Shop content */}
    <FeedWrapper>
      <div className="w-full flex flex-col items-center">
        <Image src="/shop.svg" alt="shop" height={90} width={90} />
        <h1 className="text-center font-bold text-neutral-800 text-2xl my-6">
          Shop
        </h1>
        <p className="text-muted-foreground text-center text-lg mb-6">
          Spend your points on cool stuff
        </p>
        <Items items={shopItems} />
      </div>
    </FeedWrapper>
  </div>
  );
};

export default ShopPage;
