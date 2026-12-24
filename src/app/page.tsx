import { Closing } from "@/components/home/closing";
import { FocusReel } from "@/components/home/focus-reel";
import { Hero } from "@/components/home/hero";
import { Story } from "@/components/home/story";
import { Workbench } from "@/components/workbench/workbench";

export default function Home() {
  return (
    <>
      <Hero />
      <FocusReel />
      <Story />
      <div className="mx-auto max-w-[1240px] px-5 pt-24 md:px-8 md:pt-32">
        <Workbench />
      </div>
      <Closing />
    </>
  );
}
