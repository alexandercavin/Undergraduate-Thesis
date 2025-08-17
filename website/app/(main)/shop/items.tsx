"use client";

import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import { toast } from "sonner";
import { purchaseItem } from "@/actions/purchase-items";
type Props = {
  items: ShopItem[];
};

export const Items = ({ items }: Props) => {
  const [points, setPoints] = useState<number>(0);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    fetch("/api/pointsDeduction")
      .then((res) => res.json())
      .then((data) => setPoints(data.points))
      .catch(() => toast.error("Failed to load points"));
  }, []);

  return (
    <ul className="w-full space-y-4">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex items-center w-full p-4 gap-x-4 border rounded-xl"
        >
          <Image src={item.image} alt={item.name} height={60} width={60} />
          <div className="flex-1">
            <p className="text-neutral-700 text-base lg:text-xl font-bold">
              {item.name}
            </p>
            <p className="text-sm text-muted-foreground">{item.description}</p>
          </div>
          <Button
            disabled={pending || points < item.cost}
            onClick={() => {
              startTransition(() => {
                purchaseItem(item.id, item.cost, item.name)
                  .then(() => {
                    toast.success(`You purchased ${item.name}!`);
                    setPoints((prev) => prev - item.cost); // update local state
                  })
                  .catch((err) => {
                    toast.error(err?.message || "Something went wrong");
                  });
              });
            }}
          >
            <div className="flex items-center gap-x-1">
              <Image src="/points.svg" alt="Points" height={20} width={20} />
              <p>{item.cost}</p>
            </div>
          </Button>
        </li>
      ))}
    </ul>
  );
};
